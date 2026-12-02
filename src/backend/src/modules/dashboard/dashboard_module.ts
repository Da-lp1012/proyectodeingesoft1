import { Module } from '@nestjs/common';
import { DbModule } from '../../db/db_module';
import { CardMoveService } from './card_move_service';
import { CompletionRule } from './completion_rule';

// Modulo Dashboard: registra la logica de negocio de RF-ARB-07 (T2.1):
// CompletionRule (regla RN-12) y CardMoveService (aplica la regla y guarda).
//
// PENDIENTE para T2.2 (no es parte de T2.1):
//  - Registrar la implementacion real del repositorio bajo cardRepositoryToken:
//      { provide: cardRepositoryToken, useClass: PgCardRepository }
//    PgCardRepository es la tarea T1.2 (Silvana). Sin ese proveedor, CardMoveService
//    no puede resolver su dependencia (cards), asi que este modulo TODAVIA no se
//    importa en AppModule: hacerlo romperia el arranque de la app. La logica igual
//    queda cubierta por pruebas aisladas con un repositorio en memoria (ver el test).
//  - Agregar BoardController al arreglo de controllers cuando se integre (T3.2, Fredy).
@Module({
  imports: [DbModule],
  providers: [CompletionRule, CardMoveService],
  exports: [CardMoveService],
})
export class DashboardModule {}
