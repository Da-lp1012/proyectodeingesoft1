import { Controller, Get, Inject, ForbiddenException, Param, Req, UseGuards } from '@nestjs/common';
import { ValidationError } from '../../common/validation_error';
import { DevAuthGuard, RequestWithUser } from '../../common/dev_auth_guard';
import { CardTreeService } from './card_tree_service';
import { MembershipRepository, membershipRepositoryToken } from './membership_repository';

// Forma de un UUID (mismo criterio que BoardController, T3.2): teamId debe ser UUID;
// otra forma es INVALID_INPUT y se rechaza ANTES de tocar la base (con el repositorio
// real PostgreSQL fallaria con "invalid input syntax for type uuid" -> 500).
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// CardTreeController — punto de entrada HTTP del Modulo Dashboard para la consulta del
// arbol de tarjetas (P4, contrato T3.1 Seccion 6; GET /api/teams/:teamId/cards).
//
// Orden de verificaciones (ADR 0007), igual que BoardController:
//   1. GUARD (DevAuthGuard): token invalido/ausente -> 401 UNAUTHENTICATED (antes del metodo).
//   2. Validar teamId como UUID -> 400 INVALID_INPUT.
//   3. Verificar membresia con findMembership -> 403 ACCESS_DENIED si no es miembro.
//   4. Delegar en CardTreeService.getTree -> 200 con la lista de nodos.
//
// El controlador NO cuenta pendingChildrenCount ni ordena: eso lo hace el servicio
// (contrato T3.1, Seccion 6.4 y 10.1). Solo traduce entre HTTP y el servicio.
//
// Se separa de BoardController a proposito: mover/cerrar (PATCH) escribe y aplica RN-12;
// consultar (GET) solo lee. Son responsabilidades distintas que cambian por razones
// distintas (igual que Hare separo CardRepository de CardTreeRepository).
@UseGuards(DevAuthGuard)
@Controller('api/teams/:teamId/cards')
export class CardTreeController {
  constructor(
    // @Inject explicito: el proyecto corre con tsx (esbuild) y no emite metadata de
    // tipos, asi que Nest no resuelve las dependencias solo por el tipo.
    @Inject(CardTreeService) private readonly cardTreeService: CardTreeService,
    @Inject(membershipRepositoryToken) private readonly memberships: MembershipRepository,
  ) {}

  // GET /api/teams/:teamId/cards — arbol de tarjetas del equipo.
  // Orden ADR 0007: 401 (guard) -> 400 (UUID) -> 403 (membresia) -> 200.
  @Get()
  async getTree(@Param('teamId') teamId: string, @Req() request: RequestWithUser) {
    // 1. (GUARD) ya ocurrio: si el token era invalido, respondio 401. userId ya esta.
    const userId = request.userId as string;
    // 2. Validar teamId como UUID -> 400 (INVALID_INPUT) via ValidationError.
    if (!uuidPattern.test(teamId)) {
      throw new ValidationError('INVALID_INPUT', 'El identificador de equipo no es válido');
    }
    // 3. Verificar membresia -> 403 (ACCESS_DENIED). Un equipo inexistente tambien da
    //    null, asi que responde 403 igual (no revela que equipos existen; contrato T3.1).
    const membership = await this.memberships.findMembership(userId, teamId);
    if (membership === null) {
      throw new ForbiddenException({ code: 'ACCESS_DENIED', error: 'No perteneces a este equipo' });
    }
    // 4. El servicio calcula pendingChildrenCount y ordena; el controlador no cuenta ni ordena.
    return this.cardTreeService.getTree(teamId);
  }
}
