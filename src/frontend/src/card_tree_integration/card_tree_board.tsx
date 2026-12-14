// ============================================================================
// T5.2 — Contenedor del árbol conectado a la API (CU-19 / RN-12)
// ============================================================================
//
// Responsable: Deisy Viviana Lara Sisa (T5.2). Archivo propio de T5.2.
//
// Une la lógica de integración (useCardTree) con la vista de T4.1/T4.2
// (CardTreeView). Es el único punto donde la interfaz del árbol habla con la API.
//
// La vista es presentación: se le pasan `nodes`, `errorMessage`, `isLoading`,
// `onCloseNode` (el botón "Cerrar" que la maqueta ya trae) y `onSelectNode` (notifica
// qué tarjeta se seleccionó en el tablero). El movimiento a una columna distinta de DONE
// (caso "fuera de Hecho", contrato §9.7) se dispara desde la barra de acciones de T5.2,
// que actúa sobre la tarjeta seleccionada en el tablero. Así no se añade nada dentro de
// la tarjeta (se respeta el componente de T4.1/T4.2 y su tamaño fijo).
//
// No se usa tree_mock.ts: la integración es contra el backend real (T3.2 + P4).

import { useEffect, useState } from 'react';
import type { Column } from '../api';
import { CardTreeView } from '../card_tree/card_tree_view';
import type { CardTreeNodeData } from '../card_tree/card_tree_types';
import { columnLabels } from '../card_tree/card_category';
import { useCardTree } from './use_card_tree';

export interface CardTreeBoardProps {
  // Equipo cuyo árbol se muestra. En este incremento se pasa desde app.tsx
  // (no hay selector de equipo todavía; el login real es OQ-1).
  teamId: string;
}

// Columnas a las que se puede mover desde la barra (DONE se hace con "Cerrar").
const movableColumns: Column[] = ['TO_DO', 'IN_PROGRESS'];

export function CardTreeBoard({ teamId }: CardTreeBoardProps) {
  const { nodes, isLoading, errorMessage, close, move } = useCardTree(teamId);

  // Tarjeta seleccionada EN EL TABLERO (la vista la notifica por onSelectNode).
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Si el árbol se recarga y la tarjeta seleccionada ya no está, se limpia.
  useEffect(() => {
    if (selectedId && !nodes.some((n) => n.id === selectedId)) setSelectedId(null);
  }, [nodes, selectedId]);

  const selected = nodes.find((n) => n.id === selectedId) ?? null;

  return (
    <div className="t52-board">
      {/*
        Barra de acciones de T5.2 (fuera de la tarjeta). Actúa sobre la tarjeta que esté
        seleccionada en el tablero:
          - "Cerrar (a Hecho)": mover a DONE → prueba AC-ARB-07.1/.2/.3 (RN-12).
          - "Mover a Por hacer / En progreso": caso "fuera de Hecho" (contrato §9.7).
        El botón "Cerrar" de cada tarjeta (de la maqueta) sigue funcionando en paralelo.
      */}
      <div className="t52-actions" role="group" aria-label="Acciones sobre la tarjeta seleccionada">
        <span className="t52-actions__label">
          {selected ? (
            <>Tarjeta: <strong>{selected.title}</strong> ({columnLabels[selected.column]})</>
          ) : (
            'Selecciona una tarjeta en el tablero para moverla o cerrarla.'
          )}
        </span>

        <button
          type="button"
          disabled={!selected || selected.column === 'DONE' || isLoading}
          onClick={() => selected && void close(selected.id)}
          title="Mover la tarjeta a Hecho (aplica RN-12)"
        >
          Cerrar (a Hecho)
        </button>

        {movableColumns.map((columna) => (
          <button
            key={columna}
            type="button"
            disabled={!selected || selected.column === columna || isLoading}
            onClick={() => selected && void move(selected.id, columna)}
            title={`Mover la tarjeta a ${columnLabels[columna]}`}
          >
            Mover a {columnLabels[columna]}
          </button>
        ))}
      </div>

      <CardTreeView
        // `CardNode` de api.ts cumple la forma de `CardTreeNodeData` (trae además
        // `position`, que la vista no usa). Se pasa tal cual, sin conversión.
        nodes={nodes}
        isLoading={isLoading}
        errorMessage={errorMessage}
        // El botón "Cerrar" de cada tarjeta (de la maqueta) cierra = mover a DONE
        // (contrato §7.1). El hook aplica la convención de posición §7.4 y recarga.
        onCloseNode={(node: CardTreeNodeData) => void close(node.id)}
        // Selección en el tablero: la barra de arriba actúa sobre esta tarjeta.
        onSelectNode={setSelectedId}
      />
    </div>
  );
}
