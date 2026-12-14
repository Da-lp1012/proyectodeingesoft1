import { CardTreeRow } from './card_tree_model';

// Contrato que usa el servicio del árbol para leer las tarjetas de un equipo (P4, capa 2 del
// contrato T3.1, Sección 10.1). Es una interfaz APARTE de `CardRepository`, a propósito:
// `CardRepository` es el contrato del movimiento (David) y varias pruebas lo implementan en
// memoria; añadirle un método las rompería. Quien implemente la lectura real puede hacerlo en la
// misma clase que ya implementa `CardRepository` (PgCardRepository, Silvana):
//
//   class PgCardRepository implements CardRepository, CardTreeRepository { ... }
//
// Solo acceso a datos: sin reglas de negocio y sin calcular `pendingChildrenCount`.
export interface CardTreeRepository {
  // Todas las tarjetas del equipo, de cualquier columna y nivel, en UNA sola consulta filtrada
  // por equipo (`WHERE equipo_id = $1`, que soporta el índice ix_tarjetas_equipo_id). Solo las
  // columnas id, padre_id, titulo, columna y posicion, con la columna traducida de la base
  // (por_hacer / en_progreso / hecho) a `Column` (TO_DO / IN_PROGRESS / DONE). El orden de las
  // filas no importa: el servicio lo aplica. Lista vacía si el equipo no tiene tarjetas o no
  // existe (la existencia del equipo y la membresía las comprueba el controlador, no este método).
  findTreeRowsByTeam(teamId: string): Promise<CardTreeRow[]>;
}

// Las interfaces no existen en tiempo de ejecución, así que Nest necesita este token para
// inyectar la implementación (igual que cardRepositoryToken).
export const cardTreeRepositoryToken = Symbol('CardTreeRepository');
