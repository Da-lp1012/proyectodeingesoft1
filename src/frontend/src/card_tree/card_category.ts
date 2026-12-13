import type { CardTreeColumn, CardTreeNodeData } from './card_tree_types';

// Estado derivado de una tarjeta en el árbol (contrato T3.1 v0.6, Sección 5.4, [Interpretación]).
// No es una columna ni un dato guardado: se calcula con `column` y `pendingChildrenCount`
// en el momento de dibujar. `pendingChildrenCount` lo calcula el servidor [Decisión P4].
export type CardCategory = 'ABIERTO' | 'BLOQUEADO' | 'CERRADO';

// Regla de la Sección 5.4:
//   CERRADO   -> column = DONE
//   BLOQUEADO -> column distinta de DONE y al menos una subtarea directa pendiente
//   ABIERTO   -> column distinta de DONE y ninguna subtarea directa pendiente
// BLOQUEADO significa "no se puede cerrar ahora", no "no se puede mover".
export function cardCategoryOf(node: Pick<CardTreeNodeData, 'column' | 'pendingChildrenCount'>): CardCategory {
  if (node.column === 'DONE') return 'CERRADO';
  return node.pendingChildrenCount > 0 ? 'BLOQUEADO' : 'ABIERTO';
}

export const categoryLabels: Record<CardCategory, string> = {
  ABIERTO: 'Abierto',
  BLOQUEADO: 'Bloqueado',
  CERRADO: 'Cerrado',
};

// La columna es información secundaria: dónde está la tarjeta en el tablero.
export const columnLabels: Record<CardTreeColumn, string> = {
  TO_DO: 'Por hacer',
  IN_PROGRESS: 'En progreso',
  DONE: 'Hecho',
};
