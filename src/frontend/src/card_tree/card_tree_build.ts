import type { CardTreeNodeData } from './card_tree_types';

// Reconstrucción del árbol a partir de la lista plana del contrato (T3.1 v0.6, Sección 6.5).
//
// La lista trae todas las tarjetas del equipo; la jerarquía se expresa con `parentId`.
// Los hijos de cada nodo conservan el orden de la lista (Sección 6.4): aquí no se reordena.
//
// Datos inconsistentes. El contrato exige que todo `parentId` apunte a otro nodo de la
// respuesta y que no haya ciclos (Sección 6.3), pero la base no garantiza RN-06 ni RN-11
// por sí sola, y el contrato no define cómo reacciona el cliente si eso falla. Decisión de
// T4.1: ningún nodo se oculta y ningún recorrido puede ser infinito. Los casos anómalos se
// dibujan con una "raíz visual" y se informan en `issues`.

/**
 * Por qué un nodo se dibuja como raíz.
 * - `real`: `parentId === null`. Es una raíz según el contrato.
 * - `missingParent`: su `parentId` no está en la lista. Raíz visual; conserva su `parentId`.
 * - `cycle`: integrante de un ciclo elegido para representarlo. Raíz visual; se omite
 *   únicamente el enlace hacia su padre, que también pertenece al ciclo.
 */
export type RootKind = 'real' | 'missingParent' | 'cycle';

export interface TreeNodeInfo {
  node: CardTreeNodeData;
  /** Hijos dibujados, en el orden de la lista. */
  childIds: string[];
  /** 0 en las raíces (reales o visuales). */
  depth: number;
  /** `null` si el nodo no es raíz. */
  rootKind: RootKind | null;
  /** El nodo forma parte de un ciclo de `parentId`. */
  inCycle: boolean;
  hasChildren: boolean;
  /**
   * Padre en el árbol dibujado: el `parentId` del contrato salvo en las raíces, donde es
   * `null` (en una raíz de ciclo, el enlace omitido no se dibuja). Solo se usa para recorrer
   * las relaciones padre-hija ya existentes; no crea relaciones nuevas.
   */
  drawnParentId: string | null;
  /** Descendientes dibujados en todos los niveles. No es `pendingChildrenCount`. */
  descendantCount: number;
  /** El nodo es una anomalía (padre ausente o integrante de un ciclo). */
  isAnomaly: boolean;
  /** Algún descendiente es una anomalía: plegar esta rama no debe esconderlo en silencio. */
  descendantHasAnomaly: boolean;
}

export type TreeIssue =
  | { kind: 'missingParent'; nodeId: string; missingParentId: string }
  | { kind: 'cycle'; rootId: string; memberIds: string[]; omittedParentId: string }
  | { kind: 'duplicateId'; nodeId: string };

export interface CardTree {
  /** Raíces con `parentId === null`, en el orden de la lista. */
  realRootIds: string[];
  /** Raíces visuales (padre ausente o ciclo), en el orden de la lista. */
  visualRootIds: string[];
  byId: Map<string, TreeNodeInfo>;
  /** Recorrido en profundidad desde las raíces (reales primero): orden del DOM. */
  order: string[];
  issues: TreeIssue[];
}

export function buildCardTree(nodes: readonly CardTreeNodeData[]): CardTree {
  const byId = new Map<string, TreeNodeInfo>();
  const listIndex = new Map<string, number>();
  const issues: TreeIssue[] = [];
  const unique: CardTreeNodeData[] = [];

  // 1. Índice por id. Un id repetido no puede dibujarse dos veces: se conserva la primera
  //    aparición y se informa, en lugar de que una de las dos desaparezca en silencio.
  for (const node of nodes) {
    if (byId.has(node.id)) {
      issues.push({ kind: 'duplicateId', nodeId: node.id });
      continue;
    }
    byId.set(node.id, {
      node,
      childIds: [],
      depth: 0,
      rootKind: null,
      inCycle: false,
      hasChildren: false,
      drawnParentId: null,
      descendantCount: 0,
      isAnomaly: false,
      descendantHasAnomaly: false,
    });
    listIndex.set(node.id, unique.length);
    unique.push(node);
  }

  // 2. Resolver la cadena de padres de cada nodo, sin recursión. Como cada tarjeta tiene
  //    como mucho un padre, subir por `parentId` solo puede terminar en una raíz real, en un
  //    padre ausente o en un ciclo. Cada nodo se resuelve una sola vez (coste lineal).
  const resolved = new Set<string>();
  for (const start of unique) {
    if (resolved.has(start.id)) continue;

    const path: string[] = [];
    const pathPosition = new Map<string, number>();
    let currentId: string | null = start.id;

    while (currentId !== null && !resolved.has(currentId)) {
      const cycleStart = pathPosition.get(currentId);
      if (cycleStart !== undefined) {
        // Se volvió a un nodo del camino actual: los integrantes reales del ciclo son
        // exactamente los nodos desde ese punto hasta el final del camino. Los anteriores
        // son descendientes del ciclo y conservan a su padre.
        const memberIds = path
          .slice(cycleStart)
          .sort((a, b) => (listIndex.get(a) ?? 0) - (listIndex.get(b) ?? 0));
        for (const memberId of memberIds) {
          const member = byId.get(memberId);
          if (member) member.inCycle = true;
        }
        // La raíz de rescate se elige SOLO entre los integrantes: el primero de la lista.
        const rescueId = memberIds[0];
        const rescue = byId.get(rescueId);
        if (rescue) {
          rescue.rootKind = 'cycle';
          issues.push({
            kind: 'cycle',
            rootId: rescueId,
            memberIds,
            omittedParentId: rescue.node.parentId ?? '',
          });
        }
        break;
      }

      const info = byId.get(currentId);
      if (!info) break;
      pathPosition.set(currentId, path.length);
      path.push(currentId);

      const parentId: string | null = info.node.parentId;
      if (parentId === null) {
        info.rootKind = 'real';
        break;
      }
      if (!byId.has(parentId)) {
        info.rootKind = 'missingParent';
        issues.push({ kind: 'missingParent', nodeId: currentId, missingParentId: parentId });
        break;
      }
      currentId = parentId;
    }

    for (const id of path) resolved.add(id);
  }

  // 3. Hijos de cada nodo en el orden de la lista. Las raíces (reales o visuales) no se
  //    enlazan con su padre: en una raíz de ciclo, ese es el único enlace que se omite.
  for (const node of unique) {
    const info = byId.get(node.id);
    if (!info || info.rootKind !== null || node.parentId === null) continue;
    const parent = byId.get(node.parentId);
    if (!parent) continue;
    parent.childIds.push(node.id);
    info.drawnParentId = node.parentId;
  }
  for (const info of byId.values()) info.hasChildren = info.childIds.length > 0;

  const realRootIds = unique.filter((n) => byId.get(n.id)?.rootKind === 'real').map((n) => n.id);
  const visualRootIds = unique
    .filter((n) => {
      const kind = byId.get(n.id)?.rootKind;
      return kind === 'missingParent' || kind === 'cycle';
    })
    .map((n) => n.id);

  // 4. Profundidad y orden del DOM: recorrido en profundidad, primero las raíces reales.
  //    Tras el paso 3 la estructura es un bosque, así que cada nodo se visita una vez;
  //    el conjunto `visited` es una protección adicional contra recorridos infinitos.
  const order: string[] = [];
  const visited = new Set<string>();
  for (const rootId of [...realRootIds, ...visualRootIds]) {
    const stack: { id: string; depth: number }[] = [{ id: rootId, depth: 0 }];
    while (stack.length > 0) {
      const entry = stack.pop();
      if (!entry || visited.has(entry.id)) continue;
      visited.add(entry.id);
      const info = byId.get(entry.id);
      if (!info) continue;
      info.depth = entry.depth;
      order.push(entry.id);
      for (let i = info.childIds.length - 1; i >= 0; i -= 1) {
        stack.push({ id: info.childIds[i], depth: entry.depth + 1 });
      }
    }
  }

  // 5. Datos derivados para la interacción (plegado y selección), de las hojas a la raíz:
  //    el orden del DOM es un preorden, así que recorrerlo al revés procesa antes a las hijas.
  for (const info of byId.values()) {
    info.isAnomaly = info.inCycle || info.rootKind === 'missingParent' || info.rootKind === 'cycle';
  }
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const info = byId.get(order[i]);
    if (!info) continue;
    for (const childId of info.childIds) {
      const child = byId.get(childId);
      if (!child) continue;
      info.descendantCount += 1 + child.descendantCount;
      if (child.isAnomaly || child.descendantHasAnomaly) info.descendantHasAnomaly = true;
    }
  }

  return { realRootIds, visualRootIds, byId, order, issues };
}

/** Antecesores dibujados de un nodo, desde su raíz hasta su padre. */
export function ancestorPath(tree: CardTree, id: string): string[] {
  const path: string[] = [];
  const seen = new Set<string>([id]);
  let current = tree.byId.get(id)?.drawnParentId ?? null;
  while (current !== null && !seen.has(current)) {
    seen.add(current);
    path.push(current);
    current = tree.byId.get(current)?.drawnParentId ?? null;
  }
  return path.reverse();
}

/** Todos los descendientes dibujados de un nodo, en cualquier nivel. */
export function descendantIds(tree: CardTree, id: string): Set<string> {
  const result = new Set<string>();
  const stack = [...(tree.byId.get(id)?.childIds ?? [])];
  while (stack.length > 0) {
    const current = stack.pop();
    if (current === undefined || result.has(current)) continue;
    result.add(current);
    stack.push(...(tree.byId.get(current)?.childIds ?? []));
  }
  return result;
}
