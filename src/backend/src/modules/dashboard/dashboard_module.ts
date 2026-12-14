import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db_module';
import { BoardController } from './board_controller';
import { CardMoveService } from './card_move_service';
import { CompletionRule } from './completion_rule';
import { cardRepositoryToken } from './card_repository';
import { PgCardRepository } from './pg_card_repository';
import { membershipRepositoryToken, PgMembershipRepository } from './membership_repository';
// Consulta del arbol (P4): controlador GET, servicio y token del repositorio de lectura.
import { CardTreeController } from './card_tree_controller';
import { CardTreeService } from './card_tree_service';
import { cardTreeRepositoryToken } from './card_tree_repository';

// Modulo Dashboard: logica de negocio de RF-ARB-07.
//   - CompletionRule: regla RN-12 (cuenta subtareas pendientes).
//   - CardMoveService: aplica la regla y guarda el movimiento.
//   - cardRepositoryToken -> PgCardRepository: la implementacion real contra PostgreSQL
//     (T1.2, Silvana). CardMoveService depende de la interfaz CardRepository por este
//     token; aqui se decide que use la version de PostgreSQL (en los tests se reemplaza
//     por una en memoria). Esto es lo que conecta la logica con la persistencia real (T2.2).
//
// T3.2 (Fredy): BoardController es el punto de entrada HTTP; usa CardMoveService y, para
// el 403, el repositorio de membresias (findMembership, T6.2). El guard de autenticacion
// (ADR 0007) se aplica en el propio controlador con @UseGuards(DevAuthGuard).
//
// P4 (Fredy): CardTreeController expone GET /api/teams/:teamId/cards y delega en
// CardTreeService (Hare). cardRepositoryToken y cardTreeRepositoryToken apuntan ambos a
// la MISMA instancia de PgCardRepository con useExisting (lo pidio Hare en P4): asi
// movimiento y consulta comparten un solo repositorio en vez de crear dos instancias.
@Module({
  imports: [DbModule],
  controllers: [BoardController, CardTreeController],
  providers: [
    CompletionRule,
    CardMoveService,
    CardTreeService,
    PgCardRepository,
    { provide: cardRepositoryToken, useExisting: PgCardRepository },
    { provide: cardTreeRepositoryToken, useExisting: PgCardRepository },
    { provide: membershipRepositoryToken, useClass: PgMembershipRepository },
  ],
  exports: [CardMoveService],
})
export class DashboardModule {}
