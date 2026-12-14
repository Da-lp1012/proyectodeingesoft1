import {
  Body,
  Controller,
  ForbiddenException,
  Inject,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ValidationError } from '../../common/validation_error';
import { DevAuthGuard, RequestWithUser } from '../../common/dev_auth_guard';
import { CardMoveService } from './card_move_service';
import { Column } from './card_model';
import { MembershipRepository, membershipRepositoryToken } from './membership_repository';

// Maximo valor de posicion: coincide con el tope de un integer de 4 bytes de
// PostgreSQL (2^31 - 1), que es el tipo de la columna `posicion` en la tabla
// tarjetas (001_rf_arb_07.sql, T1.1 de Silvana). Rechazar aqui un valor mayor
// evita que la peticion llegue a la base solo para fallar alla con un error menos
// claro; el minimo 1 lo fija el contrato T3.1 y el CHECK (posicion >= 1) del SQL.
const maxPosition = 2147483647;

// Forma de un identificador UUID (8-4-4-4-12 en hexadecimal). El contrato T3.1 (A-6)
// define teamId y cardId como UUID; un valor con otra forma es INVALID_INPUT y debe
// rechazarse ANTES de llamar al servicio, porque con el repositorio real PostgreSQL
// fallaria con "invalid input syntax for type uuid" y responderia 500. No se restringe
// la version del UUID: el contrato solo pide que sea un UUID.
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// BoardController — punto de entrada HTTP del Modulo Dashboard para RF-ARB-07 (T3.2 / SLAC-9).
//
// Orden de verificaciones (ADR 0007):
//   1. GUARD (DevAuthGuard): valida el token. Sin token / invalido -> 401 UNAUTHENTICATED,
//      antes de entrar al metodo. Si es valido, deja el userId en request.userId.
//   2. Validar la entrada (teamId, cardId, columna, posicion) -> 400 INVALID_INPUT.
//   3. Verificar membresia con findMembership -> 403 ACCESS_DENIED si no es miembro.
//   4. Delegar en CardMoveService (aplica RN-12) -> 200 MOVED/BLOCKED, o 404 si la tarjeta
//      no existe. La regla RN-12 NO vive aqui.
//
// El 400 va antes que el 403 a proposito (ADR 0007): un identificador mal formado se
// rechaza antes de consultar la base de membresias. El controlador traduce entre HTTP y
// el servicio; no aplica la regla de cierre ni accede directamente a la persistencia.
//
// Contrato de rutas, respuestas y codigos: docs/design/03_Contratos_JSON_RF-ARB-07.md (T3.1 v0.6).
@UseGuards(DevAuthGuard)
@Controller('api/teams/:teamId/cards/:cardId')
export class BoardController {
  // NestJS inyecta el servicio real (T2.1, David) y el repositorio de membresias
  // (T6.2, Silvana). El @Inject explicito es necesario porque el proyecto corre con
  // tsx; membershipRepositoryToken identifica la implementacion a inyectar.
  constructor(
    @Inject(CardMoveService) private readonly cardMoveService: CardMoveService,
    @Inject(membershipRepositoryToken) private readonly memberships: MembershipRepository,
  ) {}

  // Mover (incluye cerrar) una tarjeta. Cerrar = mover a DONE (RF-ARB-07 4.3).
  // Ruta completa: PATCH /api/teams/:teamId/cards/:cardId/move  (contrato T3.1, decision P2).
  // Es PATCH porque modifica una tarjeta existente, no crea una nueva.
  @Patch('move')
  async moveCard(
    @Param('teamId') teamId: string,
    @Param('cardId') cardId: string,
    // El cuerpo llega sin garantias de tipo (viene del cliente); se valida abajo.
    // No se acepta userId del cuerpo: la identidad la fija el guard desde el token
    // (contrato T3.1, D2 A-2). El userId se lee de request.userId (paso del guard).
    @Body() body: { targetColumn?: unknown; position?: unknown } | undefined,
    @Req() request: RequestWithUser,
  ) {
    // 1. (GUARD) Ya ocurrio antes de este metodo: si el token era invalido, respondio 401.
    //    Aqui el userId ya esta disponible.
    const userId = request.userId as string;

    // 2. Validacion de entrada -> 400 (INVALID_INPUT) via ValidationError. teamId y cardId
    //    se validan como UUID antes de tocar la base (evita un 500 de PostgreSQL).
    this.parseId(teamId, 'equipo');
    this.parseId(cardId, 'tarjeta');
    const targetColumn = this.parseColumn(body?.targetColumn);
    const position = this.parsePosition(body?.position);

    // 3. Verificacion de membresia -> 403 (ACCESS_DENIED) si el usuario no es del equipo.
    //    Se hace DESPUES de validar (ADR 0007), para que el 400 salga antes que el 403.
    //    Un equipo inexistente tambien da null, asi que responde 403 igual (no revela
    //    que equipos existen; contrato T3.1).
    const membership = await this.memberships.findMembership(userId, teamId);
    if (membership === null) {
      throw new ForbiddenException({
        code: 'ACCESS_DENIED',
        error: 'No perteneces a este equipo',
      });
    }

    // 4. Delegar la decision al servicio real. Aplica RN-12 (si el destino es DONE) y
    //    devuelve un MoveResult; lanza NotFoundError (-> 404) si la tarjeta no existe.
    const result = await this.cardMoveService.moveCard(teamId, cardId, targetColumn, position);

    // Traducir el MoveResult al JSON del contrato (T3.1, seccion 7): outcome = MOVED si
    // se movio, BLOCKED si RN-12 lo impidio; pendingCount = subtareas pendientes (0 si
    // MOVED). Tanto MOVED como BLOCKED se devuelven con HTTP 200 (decision P1): BLOCKED
    // no es un error, es un resultado valido de la operacion.
    return {
      outcome: result.isMoved() ? 'MOVED' : 'BLOCKED',
      pendingCount: result.getPendingCount(),
    };
  }

  // Valida la columna destino. Se compara contra Object.values(Column), NO con
  // `value in Column`: el operador `in` acepta propiedades heredadas de Object
  // ("toString", "constructor"), que pasarian como columnas falsas.
  private parseColumn(value: unknown): Column {
    const columnValues: string[] = Object.values(Column);
    if (typeof value !== 'string' || !columnValues.includes(value)) {
      throw new ValidationError('INVALID_INPUT', 'La columna destino no es válida');
    }
    return value as Column;
  }

  // Valida que un identificador de ruta tenga forma de UUID; si no, 400. 'nombre' arma
  // el mensaje (equipo / tarjeta). Se valida antes del servicio para no mandar un valor
  // mal formado al repositorio real (evita un 500 de PostgreSQL).
  private parseId(value: string, nombre: string): void {
    if (!uuidPattern.test(value)) {
      throw new ValidationError('INVALID_INPUT', `El identificador de ${nombre} no es válido`);
    }
  }

  // Valida la posicion: entero entre 1 y maxPosition. El minimo 1 lo fija el contrato
  // T3.1 y el CHECK (posicion >= 1) del SQL de T1.1; el maximo es el tope del integer.
  private parsePosition(value: unknown): number {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > maxPosition
    ) {
      throw new ValidationError(
        'INVALID_INPUT',
        `La posición debe ser un entero entre 1 y ${maxPosition}`,
      );
    }
    return value;
  }
}
