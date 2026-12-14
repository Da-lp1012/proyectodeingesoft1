// ============================================================================
// T5.2 — Lógica de integración del árbol con la API (CU-19 / RN-12)
// ============================================================================
//
// Responsable: Deisy Viviana Lara Sisa (T5.2). Archivo propio de T5.2.
//
// Conecta el cliente HTTP de T5.1 (`api.ts`: fetchTree, moveCard) con la vista
// del árbol de T4.1/T4.2 (`card_tree/`). No toca ninguno de esos archivos: solo
// los consume. Aquí vive el estado de React que el contrato (T3.1 §10.4) y el
// documento de T5.1 (§7) dejaron explícitamente para T5.2:
//   - estado de carga (isLoading) y de error (errorMessage),
//   - volver a pedir el árbol tras un movimiento o un fallo (decisión de T5.2),
//   - la convención de posición al cerrar/mover (contrato §7.4).
//
// Lo que NO hace: no muestra el texto técnico `error` del servidor (lo hace
// api.ts con `code`), no decide RN-12 (lo hace el servidor), no usa tree_mock.ts.

import { useCallback, useEffect, useState } from 'react';
import {
  type CardNode,
  type Column,
  fetchTree,
  moveCard,
} from '../api';

// Estado que la vista necesita para pintarse (coincide con las props de T4.2:
// nodes, isLoading, errorMessage).
export interface CardTreeState {
  nodes: CardNode[];
  isLoading: boolean;
  // Mensaje de usuario ya traducido por api.ts (nunca el texto técnico del servidor).
  errorMessage: string | null;
}

const initialState: CardTreeState = { nodes: [], isLoading: false, errorMessage: null };

/**
 * Convención de posición del contrato §7.4: al cerrar una tarjeta (o moverla a
 * otra columna sin que el usuario elija posición), se envía
 *   position = 1 + la mayor `position` de la columna destino en la última
 *   respuesta del árbol, sin contar la propia tarjeta. 1 si no hay ninguna.
 * Es el MISMO criterio que usa T4.1, para que interfaz y evidencias envíen la
 * misma petición.
 */
export function nextPosition(nodes: readonly CardNode[], targetColumn: Column, cardId: string): number {
  let max = 0;
  for (const node of nodes) {
    if (node.column === targetColumn && node.id !== cardId && node.position > max) {
      max = node.position;
    }
  }
  return max + 1;
}

/**
 * Hook de integración del árbol. Devuelve el estado para la vista y tres acciones:
 * `reload` (cargar/recargar el árbol), `close` (cerrar una tarjeta = moverla a DONE)
 * y `move` (mover a otra columna distinta de DONE, caso "fuera de Hecho").
 *
 * Decisión de T5.2 (documentada): tras un movimiento (éxito, BLOCKED o error) y
 * tras un fallo de red se vuelve a pedir el árbol, porque el contrato no define
 * cómo se actualiza el cliente (contrato §5.4 "solo válida para la última lectura";
 * T5.1 doc §5). Así la vista siempre refleja el estado real de PostgreSQL y el
 * `pendingChildrenCount` queda al día. Si el movimiento se rechazó, el re-fetch
 * devuelve la tarjeta a su columna sin que el cliente adivine el estado.
 */
export function useCardTree(teamId: string) {
  const [state, setState] = useState<CardTreeState>(initialState);

  // Carga (o recarga) el árbol. Pone isLoading mientras espera y guarda el
  // mensaje de api.ts si falla. No lanza excepción: api.ts devuelve un resultado.
  const reload = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true, errorMessage: null }));
    const result = await fetchTree(teamId);
    if (result.status === 'ok') {
      setState({ nodes: result.cards, isLoading: false, errorMessage: null });
    } else {
      // Error de carga: se conserva el árbol que hubiera y se muestra el mensaje.
      setState((prev) => ({ ...prev, isLoading: false, errorMessage: result.message }));
    }
  }, [teamId]);

  // Cierra una tarjeta: la mueve a DONE con la posición de la convención §7.4.
  // Devuelve el resultado de moveCard por si la vista quiere reaccionar, pero el
  // estado (carga/error) y el re-fetch los gestiona este hook.
  const close = useCallback(
    async (cardId: string) => {
      const position = nextPosition(state.nodes, 'DONE', cardId);
      setState((prev) => ({ ...prev, isLoading: true, errorMessage: null }));
      const result = await moveCard(teamId, cardId, { targetColumn: 'DONE', position });

      // BLOCKED (RN-12) y error NO son lo mismo, pero en los dos casos la tarjeta
      // vuelve a su columna (D2 §1.1; contrato §10.4) y se muestra el mensaje de
      // api.ts. MOVED no trae mensaje. En todos los casos se recarga el árbol
      // (decisión de T5.2) para reflejar el estado real de la base.
      const message =
        result.status === 'blocked' || result.status === 'error' ? result.message : null;

      // Se recarga el árbol; reload deja isLoading en false al terminar. Si hubo
      // mensaje (bloqueo o error), se conserva tras la recarga.
      await reload();
      if (message !== null) {
        setState((prev) => ({ ...prev, errorMessage: message }));
      }
      return result;
    },
    [teamId, state.nodes, reload],
  );

  // Mueve una tarjeta a otra columna (TO_DO o IN_PROGRESS), con la posición de la
  // convención §7.4. Cubre el caso "fuera de Hecho" (contrato 9.7): RN-12 no se
  // aplica, así que el servidor responde MOVED aunque la tarjeta tenga pendientes.
  // Mismo patrón que `close`: estados de carga/error y re-fetch del árbol.
  const move = useCallback(
    async (cardId: string, targetColumn: Column) => {
      const position = nextPosition(state.nodes, targetColumn, cardId);
      setState((prev) => ({ ...prev, isLoading: true, errorMessage: null }));
      const result = await moveCard(teamId, cardId, { targetColumn, position });
      const message = result.status === 'error' ? result.message : null;
      await reload();
      if (message !== null) {
        setState((prev) => ({ ...prev, errorMessage: message }));
      }
      return result;
    },
    [teamId, state.nodes, reload],
  );

  // Carga inicial del árbol al montar o si cambia el equipo.
  useEffect(() => {
    void reload();
  }, [reload]);

  return { ...state, reload, close, move };
}
