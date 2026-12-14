// Datos que necesita la vista del bosque de tareas (T4.1). Es un tipo de PRESENTACIÓN, no un
// tipo de la API: describe solo los campos que la vista lee para dibujar cada tarjeta.
//
// Es estructuralmente compatible con `CardNode` del contrato T3.1 v0.6 (Sección 4.2): todo
// `CardNode` cumple este tipo, así que la vista podrá recibir directamente la lista de la API
// cuando se integre (T4.2 y T5.2) sin conversiones. `CardNode` trae además `position`, que la
// vista no usa: el orden de las tarjetas ya llega en la propia lista (Sección 6.4).
//
// Los valores de columna son los del contrato (Sección 4.1). Este archivo no define ni
// sustituye el contrato; si el contrato cambia, se ajusta aquí lo que la vista necesite.

/** Columna de una tarjeta, con los valores del contrato (T3.1 Sección 4.1). */
export type CardTreeColumn = 'TO_DO' | 'IN_PROGRESS' | 'DONE';

/** Una tarjeta tal como la necesita la vista del bosque. */
export interface CardTreeNodeData {
  readonly id: string;
  /** Tarjeta madre; `null` si es raíz. */
  readonly parentId: string | null;
  readonly title: string;
  readonly column: CardTreeColumn;
  /** Subtareas directas fuera de `DONE`, calculadas por el servidor (T3.1 Sección 4.2, P4). */
  readonly pendingChildrenCount: number;
}
