import { Injectable } from '@nestjs/common';
import { Column, MoveResult } from './card_model';

// =============================================================================
// STUB TEMPORAL  (NO es la logica real de RN-12)
// -----------------------------------------------------------------------------
// Este archivo es un REEMPLAZO DE MENTIRA del CardMoveService real, que lo
// implementa David en T2.1 (SLAC-5). Sirve solo para que el BoardController de
// T3.2 (SLAC-9) se pueda construir y probar con Postman mientras el servicio
// real no esta integrado en main.
//
// La regla de abajo es FALSA y predecible, no aplica RN-12 de verdad:
//   - destino DONE            -> finge 2 subtareas pendientes -> BLOCKED(2)
//   - cualquier otra columna  -> MOVED
//
// No lee la base de datos, no cuenta subtareas reales, no verifica nada.
// Cuando se integre el CardMoveService real (SLAC-5/SLAC-6), este archivo se
// borra y el modulo inyecta el servicio verdadero. La firma de moveCard() se
// mantiene identica al diseño (D1 3.2, D2 3.1) para que el cambio sea directo.
// =============================================================================
@Injectable()
export class CardMoveService {
  // Misma firma que el servicio real: recibe equipo, tarjeta, columna destino y
  // posicion, y devuelve un MoveResult (nunca lanza por regla de negocio).
  // async / Promise<MoveResult>: el servicio REAL de David (T2.1) es asincrono porque
  // consulta la base. El stub imita esa firma para que el BoardController ya use await
  // y, al integrar el servicio real, no haya que cambiar el controlador (CN-3).
  async moveCard(
    teamId: string,
    cardId: string,
    targetColumn: Column,
    position: number,
  ): Promise<MoveResult> {
    // Regla FALSA de juguete (ver cabecera). Solo mira la columna destino.
    if (targetColumn === Column.DONE) {
      return MoveResult.blocked(2);
    }
    return MoveResult.success();
  }
}
