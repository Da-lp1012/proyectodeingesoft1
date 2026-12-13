import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db_module';
import { CardMoveService } from './card_move_service';
import { CompletionRule } from './completion_rule';
import { cardRepositoryToken } from './card_repository';
import { PgCardRepository } from './pg_card_repository';

// Modulo Dashboard: logica de negocio de RF-ARB-07.
//   - CompletionRule: regla RN-12 (cuenta subtareas pendientes).
//   - CardMoveService: aplica la regla y guarda el movimiento.
//   - cardRepositoryToken -> PgCardRepository: la implementacion real contra PostgreSQL
//     (T1.2, Silvana). CardMoveService depende de la interfaz CardRepository por este
//     token; aqui se decide que use la version de PostgreSQL (en los tests se reemplaza
//     por una en memoria). Esto es lo que conecta la logica con la persistencia real (T2.2).
//
// PENDIENTE (T3.2, Fredy): agregar BoardController al arreglo de controllers cuando se
// integre, con el guard de autenticacion (ADR 0007).
@Module({
  imports: [DbModule],
  providers: [
    CompletionRule,
    CardMoveService,
    { provide: cardRepositoryToken, useClass: PgCardRepository },
  ],
  exports: [CardMoveService],
})
export class DashboardModule {}
