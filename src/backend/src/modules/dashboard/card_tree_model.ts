import { Column } from './card_model';

// Modelo de LECTURA del árbol de tarjetas (consulta GET /api/teams/{teamId}/cards, contrato
// T3.1 Secciones 4.2 y 6; Propuesta P4).
//
// Es un modelo aparte de `Card` (card_model.ts) a propósito: `Card` es lo que usa el movimiento
// de tarjetas (CardMoveService, RN-12) y omite título y padre. La lectura del árbol necesita
// esos dos datos, pero no por eso se amplía `Card`: el modelo de movimiento y el de lectura
// tienen responsabilidades distintas y cambian por razones distintas.

// Una fila tal como la entrega el repositorio: solo los datos guardados de la tarjeta, con la
// columna ya traducida al enum `Column`. No lleva ningún valor calculado.
export interface CardTreeRow {
  id: string;
  // Tarjeta madre; null si es raíz (`Tarjeta.padre_id`).
  parentId: string | null;
  title: string;
  column: Column;
  position: number;
}

// Un nodo de la respuesta del árbol, con la forma exacta del `CardNode` del contrato (T3.1,
// Sección 4.2): las cinco propiedades de la fila más `pendingChildrenCount`. No es un envoltorio
// ni añade propiedades: el controlador puede devolverlo tal cual.
export interface CardNode extends CardTreeRow {
  // Subtareas DIRECTAS de la tarjeta que no están en DONE, en el momento de la lectura. No cuenta
  // nietas ni niveles inferiores, y se informa también cuando la propia tarjeta está en DONE.
  // Se calcula en el servicio con CompletionRule; nunca se guarda ni se calcula en SQL.
  pendingChildrenCount: number;
}
