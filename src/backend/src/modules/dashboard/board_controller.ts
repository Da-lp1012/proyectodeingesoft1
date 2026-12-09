import { Body, Controller, Inject, Param, Patch } from '@nestjs/common';
import { ValidationError } from '../../common/validation_error';
import { CardMoveService } from './card_move_service';
import { Column } from './card_model';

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
// Responsabilidad (y SOLO esta): traducir entre HTTP y el servicio.
//   1. Lee los datos de la peticion (equipo y tarjeta de la ruta; columna y posicion del cuerpo).
//   2. Valida la entrada; si esta mal responde 400 (INVALID_INPUT), via ValidationError.
//   3. Delega la decision al CardMoveService (la regla RN-12 NO vive aqui).
//   4. Traduce el MoveResult que devuelve el servicio al JSON del contrato T3.1.
//
// NO aplica la regla de cierre, NO consulta la base de datos y NO decide si el
// movimiento procede: eso es del CardMoveService (D1 3.2-3.4). Mantener esa
// separacion es lo que permite que la logica de negocio y el controlador se
// desarrollen y prueben por separado.
//
// Estado: construido contra un STUB de CardMoveService (card_move_service.ts) porque
// el servicio real (T2.1/T2.2, SLAC-5/SLAC-6) aun no esta integrado en main. La firma
// de la llamada ya es la definitiva del diseno, asi que al integrar el servicio real
// no cambia este controlador.
//
// Contrato de las rutas y las respuestas: docs/design/03_Contratos_JSON_RF-ARB-07.md
// (T3.1), con las Propuestas P1 (BLOCKED se responde con HTTP 200) y P2 (teamId y
// cardId van en la ruta) aun pendientes de confirmacion del equipo.
@Controller('api/teams/:teamId/cards/:cardId')
export class BoardController {
  // NestJS entrega (inyecta) el servicio al construir el controlador. El controlador
  // solo conoce la operacion que necesita, no como el servicio decide por dentro.
  // El @Inject explicito es necesario en este proyecto: al correr con tsx (sin
  // compilar con el emit de decoradores) NestJS no infiere la dependencia solo por
  // el tipo, igual que en item_controller.ts del walking skeleton.
  constructor(@Inject(CardMoveService) private readonly cardMoveService: CardMoveService) {}

  // Mover (incluye cerrar) una tarjeta. Cerrar = mover a DONE; no hay operacion de
  // cierre aparte (RF-ARB-07 4.3, contrato T3.1 seccion 1).
  // Ruta completa: PATCH /api/teams/:teamId/cards/:cardId/move  (Propuesta P2).
  // Es PATCH y no POST porque modifica una tarjeta que ya existe, no crea una nueva.
  // Es async porque el CardMoveService real (T2.1) es asincrono (devuelve
  // Promise<MoveResult>, pues consulta la base). Con await, este metodo espera el
  // resultado antes de armar la respuesta; sin await se usaria una promesa sin
  // resolver y la respuesta saldria mal (500). El stub tambien devuelve una Promise
  // para que la firma coincida con la del servicio real.
  @Patch('move')
  async moveCard(
    // teamId y cardId vienen en la ruta (Propuesta P2). El contrato exige que toda
    // operacion reciba teamId y que la busqueda filtre por equipo (RN-01); de eso se
    // encarga el servicio/repositorio, aqui solo se leen y se pasan.
    @Param('teamId') teamId: string,
    @Param('cardId') cardId: string,
    // El cuerpo llega sin garantias de tipo (viene del cliente), por eso 'unknown':
    // se valida abajo antes de usarlo. No se acepta userId del cuerpo; la identidad
    // del solicitante la fija el servidor desde la sesion (contrato T3.1, D2 A-2).
    @Body() body: { targetColumn?: unknown; position?: unknown } | undefined,
  ) {
    // 1. Validacion de entrada. Si algo no cumple, parse* lanza ValidationError y el
    //    filtro global (AppExceptionFilter) lo convierte en HTTP 400 (INVALID_INPUT).
    //    Se validan tambien teamId y cardId: con formato no-UUID, el repositorio real
    //    haria fallar a PostgreSQL con un 500; aqui se corta antes con un 400 limpio.
    this.parseId(teamId, 'equipo');
    this.parseId(cardId, 'tarjeta');
    const targetColumn = this.parseColumn(body?.targetColumn);
    const position = this.parsePosition(body?.position);

    // 2. PENDIENTE — verificacion de membresia (ACCESS_DENIED, RN-01 / RNF-SEG-02).
    //    Depende de la capacidad findMembership del Modulo Users, que todavia no
    //    existe. Cuando exista, aqui se comprueba que el solicitante pertenece al
    //    equipo y, si no, se responde 403 ACCESS_DENIED antes de llamar al servicio.

    // 3. Delegar la decision al servicio. El servicio aplica RN-12 (si el destino es
    //    DONE) y devuelve un MoveResult; este controlador no sabe como lo decide.
    //    await: el servicio real es asincrono (consulta la base).
    const result = await this.cardMoveService.moveCard(teamId, cardId, targetColumn, position);

    // 4. Traducir el MoveResult al JSON del contrato (T3.1, seccion 4.4):
    //    outcome = MOVED si se movio, BLOCKED si RN-12 lo impidio; pendingCount es el
    //    numero de subtareas directas pendientes (0 cuando MOVED). Con la Propuesta P1,
    //    tanto MOVED como BLOCKED se devuelven con HTTP 200: BLOCKED no es un error,
    //    es un resultado valido de la operacion.
    return {
      outcome: result.isMoved() ? 'MOVED' : 'BLOCKED',
      pendingCount: result.getPendingCount(),
    };
  }

  // Convierte el valor recibido en una Column valida o rechaza con 400. Acepta solo
  // los tres valores del enum (TO_DO, IN_PROGRESS, DONE); cualquier otro texto, un
  // numero o la ausencia del campo son INVALID_INPUT (contrato T3.1, seccion 4.6).
  //
  // Se compara contra Object.values(Column), NO con `value in Column`: el operador
  // `in` tambien encuentra propiedades heredadas de Object ("toString", "constructor",
  // "valueOf"), que pasarian la validacion y llegarian al servicio como columnas
  // falsas. Object.values devuelve solo los tres valores reales del enum.
  private parseColumn(value: unknown): Column {
    const columnValues: string[] = Object.values(Column);
    if (typeof value !== 'string' || !columnValues.includes(value)) {
      throw new ValidationError('La columna destino no es válida');
    }
    return value as Column;
  }

  // Comprueba que un identificador de ruta tenga forma de UUID; si no, rechaza con 400.
  // 'nombre' solo arma el mensaje (equipo / tarjeta). Se valida aqui, antes de llamar al
  // servicio, para que un valor mal formado no llegue al repositorio real y cause un 500
  // de PostgreSQL (CN-2 de la revision de T3.1).
  private parseId(value: string, nombre: string): void {
    if (!uuidPattern.test(value)) {
      throw new ValidationError(`El identificador de ${nombre} no es válido`);
    }
  }

  // Convierte el valor recibido en una posicion valida o rechaza con 400. Rango
  // aceptado: entero entre 1 y maxPosition. El minimo 1 lo fija el contrato T3.1
  // (Propuesta P6) y el CHECK (posicion >= 1) del SQL de T1.1; el maximo es el tope
  // del integer de PostgreSQL de esa misma columna. El reordenamiento de las demas
  // tarjetas al mover queda fuera de este alcance (OQ-5 sin cerrar).
  private parsePosition(value: unknown): number {
    if (
      typeof value !== 'number' ||
      !Number.isInteger(value) ||
      value < 1 ||
      value > maxPosition
    ) {
      throw new ValidationError(
        `La posición debe ser un entero entre 1 y ${maxPosition}`,
      );
    }
    return value;
  }
}
