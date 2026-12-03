import { Module } from '@nestjs/common';
import { BoardController } from './board_controller';
import { CardMoveService } from './card_move_service';

// DashboardModule — la "caja" del Modulo Dashboard para RF-ARB-07 (T3.2 / SLAC-9).
//
// Agrupa las piezas del tablero y se las presenta a NestJS: sin este modulo, las
// clases de la carpeta dashboard/ existirian como archivos sueltos que la aplicacion
// nunca cargaria. Para que la ruta del controlador quede activa, AppModule debe
// importar este modulo (ver app_module.ts).
//
//   - controllers: los puntos de entrada HTTP de esta caja (aqui, BoardController).
//   - providers:   las clases inyectables que el controlador recibe (aqui, el chef
//                  CardMoveService).
//
// Diferencia con item_module.ts del walking skeleton: ESTE modulo no importa DbModule
// ni registra un repositorio, porque el CardMoveService actual es un STUB en memoria
// que no toca la base de datos. Cuando se integre el CardMoveService real (SLAC-5/
// SLAC-6), que si usa persistencia, habra que anadir aqui su repositorio (y su
// DbModule) siguiendo el patron de item_module.ts.
@Module({
  controllers: [BoardController],
  providers: [CardMoveService],
})
export class DashboardModule {}
