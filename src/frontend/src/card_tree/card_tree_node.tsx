import { type CardCategory, categoryLabels, columnLabels } from './card_category';
import type { TreeNodeInfo } from './card_tree_build';
import { CategoryIcon, WarningIcon } from './card_tree_icons';
import type { CardTreeNodeData } from './card_tree_types';

/**
 * Papel de la tarjeta respecto a la selección actual (interacción local de presentación).
 * `none` cuando no hay ninguna tarjeta seleccionada.
 */
export type CardHighlight = 'none' | 'selected' | 'ancestor' | 'descendant' | 'dimmed';

export interface CardTreeNodeProps {
  info: TreeNodeInfo;
  category: CardCategory;
  highlight?: CardHighlight;
  /** La rama de esta tarjeta está plegada. */
  isCollapsed?: boolean;
  /** T4.2: el boton "Cerrar" emite el nodo. Conectar con la API es T5.2 (Deisy). */
  onCloseNode?: (node: CardTreeNodeData) => void;
}

const categoryModifier: Record<CardCategory, string> = {
  ABIERTO: 'open',
  BLOQUEADO: 'blocked',
  CERRADO: 'closed',
};

function pendingText(count: number): string {
  return count === 1 ? '1 pendiente' : `${count} pendientes`;
}

function subtaskText(count: number): string {
  return count === 1 ? '1 subtarea' : `${count} subtareas`;
}

// Marca de dato inconsistente (decisión de T4.1; el contrato no define la reacción del
// cliente, T3.1 Sección 6.3). Ningún nodo se oculta: se señala.
function anomalyText(info: TreeNodeInfo): { label: string; detail: string } | null {
  if (info.rootKind === 'missingParent') {
    return {
      label: 'Padre ausente',
      detail: `Su tarjeta padre (${info.node.parentId ?? ''}) no está en la respuesta del árbol.`,
    };
  }
  if (info.rootKind === 'cycle') {
    return {
      label: 'Ciclo · enlace omitido',
      detail: `Forma parte de un ciclo de tarjetas. Para dibujarlo se omite su enlace con ${
        info.node.parentId ?? ''
      }.`,
    };
  }
  if (info.inCycle) {
    return { label: 'En ciclo', detail: 'Forma parte de un ciclo de tarjetas padre e hija.' };
  }
  return null;
}

// Una tarjeta del bosque. Componente de presentación: recibe los datos ya calculados y no
// conoce su posición, la API ni el estado de la aplicación.
export function CardTreeNode({ info, category, highlight = 'none', isCollapsed = false, onCloseNode }: CardTreeNodeProps) {
  const { node } = info;
  const isRealRoot = info.rootKind === 'real';
  const anomaly = anomalyText(info);
  const pending = node.pendingChildrenCount;
  const childCount = info.childIds.length;

  const classes = [
    'card-tree-node',
    `card-tree-node--${categoryModifier[category]}`,
    isRealRoot ? 'card-tree-node--root' : '',
    info.hasChildren ? 'card-tree-node--has-children' : 'card-tree-node--leaf',
    anomaly ? 'card-tree-node--inconsistent' : '',
    isCollapsed ? 'card-tree-node--collapsed' : '',
    highlight !== 'none' ? `card-tree-node--${highlight}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const ariaParts = [
    node.title,
    `Estado: ${categoryLabels[category]}`,
    `Columna: ${columnLabels[node.column]}`,
    `Nivel ${info.depth}`,
    isRealRoot ? 'Tarea raíz' : '',
    childCount > 0 ? subtaskText(childCount) : '',
    pending > 0 ? `${pendingText(pending)} directas` : '',
    pending > 0 && category === 'CERRADO' ? 'Cerrada con subtareas directas pendientes' : '',
    isCollapsed ? `Rama plegada: ${info.descendantCount} subtareas ocultas` : '',
    anomaly ? `Dato inconsistente: ${anomaly.label}. ${anomaly.detail}` : '',
    highlight === 'selected' ? 'Seleccionada' : '',
  ].filter(Boolean);

  return (
    <article className={classes} aria-label={ariaParts.join('. ')}>
      <div className="card-tree-node__header">
        <span className={`card-tree-badge card-tree-badge--${categoryModifier[category]}`}>
          <CategoryIcon category={category} />
          {categoryLabels[category]}
        </span>
        {anomaly ? (
          <span className="card-tree-tag card-tree-tag--anomaly" data-tooltip={anomaly.detail}>
            <WarningIcon />
            {anomaly.label}
          </span>
        ) : (
          isRealRoot && <span className="card-tree-tag">Raíz</span>
        )}
      </div>

      <h3 className="card-tree-node__title" data-tooltip={node.title} data-tooltip-when="truncated">
        {node.title}
      </h3>

      <div className="card-tree-node__meta">
        <span>{columnLabels[node.column]}</span>
        {childCount > 0 && <span>{subtaskText(childCount)}</span>}
      </div>

      <div className="card-tree-node__actions">
        {pending > 0 ? (
          <span
            className="card-tree-pending"
            data-tooltip={
              category === 'CERRADO'
                ? 'Tarea cerrada con subtareas directas pendientes (T3.1 Sección 5.5, OQ-3).'
                : 'Subtareas directas que no están en Hecho.'
            }
          >
            {pendingText(pending)}
          </span>
        ) : (
          <span />
        )}
        {/*
          Botón de cierre: solo marcado y estilo. T4.2 (Fredy) añade el manejador con
          `onCloseNode`. Se deja activo también en BLOQUEADO: quien decide es el servidor
          (ADR 0003) y así se puede demostrar AC-ARB-07.1 desde la interfaz.
          PENDIENTE DE CONFIRMAR CON FREDY: ocultarlo en las tarjetas en DONE, porque mover
          a la misma columna no está definido (OQ-2).
        */}
        {node.column !== 'DONE' && (
          <button type="button" className="card-tree-close" onClick={() => onCloseNode?.(node)}>
            Cerrar
          </button>
        )}
      </div>
    </article>
  );
}
