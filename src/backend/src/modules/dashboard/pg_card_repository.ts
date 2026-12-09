import { Inject, Injectable } from '@nestjs/common';
import { DbService } from '../../db/db_service';
import { Card, Column } from './card_model';
import { CardRepository } from './card_repository';

// Implementacion real de CardRepository contra PostgreSQL (tarea T1.2).
// CardMoveService / CompletionRule dependen de la interfaz CardRepository, no de
// esta clase; en los tests se usa una version en memoria (igual que el walking
// skeleton separa ItemRepository de PgItemRepository).
//
// Traduce entre el dominio y la base:
//   - Column (TO_DO / IN_PROGRESS / DONE)  <->  columna de la tabla
//     (por_hacer / en_progreso / hecho).
//   El resto del Modulo Dashboard solo ve el enum Column; los valores en
//   espanol viven solo aqui y en la tabla (001_rf_arb_07.sql). Sin esta
//   traduccion, isDone() nunca seria verdadero y RN-12 no bloquearia.
// Solo acceso a datos: SQL explicito y parametrizado ($1, $2...), sin reglas de
// negocio (la decision de RN-12 la toma CardMoveService antes de llamar aqui).
//
// ATOMICIDAD (pendiente, OQ-4 / ADR 0003): findDirectSubtasks + updateColumn
// deberian ejecutarse como una sola operacion atomica para evitar que dos
// miembros simultaneos rompan RN-12. DbService hoy solo expone query() sobre un
// Pool, sin transacciones; para este incremento (T1.2) se acepta el riesgo y se
// deja anotado, como acordo David en la interfaz. Se resolvera al conectar T2.2.

// Column (dominio, ingles) -> valor de la columna en la base (espanol).
const columnToDb: Record<Column, string> = {
  [Column.TO_DO]: 'por_hacer',
  [Column.IN_PROGRESS]: 'en_progreso',
  [Column.DONE]: 'hecho',
};

// Valor de la base (espanol) -> Column (dominio). Inverso del anterior.
const dbToColumn: Record<string, Column> = {
  por_hacer: Column.TO_DO,
  en_progreso: Column.IN_PROGRESS,
  hecho: Column.DONE,
};

// Forma de la fila tal como sale de la base (snake_case). Solo las columnas que
// el Modulo Dashboard necesita para mover y aplicar RN-12.
interface CardRow {
  id: string;
  equipo_id: string;
  columna: string;
  posicion: number;
}

// Traduce una fila de la base al modelo de dominio Card.
function toCard(row: CardRow): Card {
  return {
    id: row.id,
    teamId: row.equipo_id,
    column: dbToColumn[row.columna],
    position: row.posicion,
  };
}

@Injectable()
export class PgCardRepository implements CardRepository {
  constructor(@Inject(DbService) private readonly db: DbService) {}

  // Busca una tarjeta por equipo e identificador. null si no existe en ese
  // equipo (una tarjeta de otro equipo tambien da null: no se distingue de una
  // inexistente, RN-01 / RN-06).
  async findById(teamId: string, cardId: string): Promise<Card | null> {
    const result = await this.db.query<CardRow>(
      'SELECT id, equipo_id, columna, posicion FROM tarjetas WHERE id = $1 AND equipo_id = $2',
      [cardId, teamId],
    );
    return result.rows.length > 0 ? toCard(result.rows[0]) : null;
  }

  // Subtareas directas de una tarjeta (las que tienen a cardId como padre).
  // Solo el nivel directo, sin nietas. Lista vacia si no tiene.
  async findDirectSubtasks(cardId: string): Promise<Card[]> {
    const result = await this.db.query<CardRow>(
      'SELECT id, equipo_id, columna, posicion FROM tarjetas WHERE padre_id = $1 ORDER BY posicion, id',
      [cardId],
    );
    return result.rows.map(toCard);
  }

  // Guarda la columna y la posicion de una tarjeta. No aplica reglas: la
  // decision de RN-12 ya la tomo CardMoveService antes de llamar aqui.
  async updateColumn(cardId: string, column: Column, position: number): Promise<void> {
    await this.db.query(
      'UPDATE tarjetas SET columna = $2, posicion = $3 WHERE id = $1',
      [cardId, columnToDb[column], position],
    );
  }
}
