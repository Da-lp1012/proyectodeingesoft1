import type { CardTree } from './card_tree_build';

// Posiciones del bosque de tareas: raíces abajo, ramas hacia arriba.
//
// Coordenadas del "mundo": la línea de suelo está en y = 0 y las filas crecen hacia arriba
// (y negativa). Así, plegar o desplegar una rama no desplaza verticalmente a las demás.
//
// Distribución compacta por contornos (variante simple de Reingold-Tilford):
//   - Cada subárbol guarda, por nivel, su borde izquierdo y derecho.
//   - Las hijas se colocan de izquierda a derecha en el orden de la lista (Sección 6.4 del
//     contrato) y cada una se acerca a la anterior todo lo que permiten los contornos de
//     los niveles que comparten. Dos tarjetas solo chocan si están en la misma fila, así
//     que un subárbol poco profundo puede ocupar el hueco que deja uno profundo.
//   - Cada madre se centra entre su primera y su última hija visibles.
// Los árboles del bosque no se encajan entre sí: cada uno ocupa su propio rectángulo
// (parcela) para que siempre se distinga qué tarjetas pertenecen a cada árbol.
//
// Las ramas van del borde superior de la madre al borde inferior de la hija, con los
// puntos de control dentro de la franja `branchGap`; una curva de Bézier queda dentro de
// la figura de sus puntos de control, así que ninguna rama invade una tarjeta.

export const treeMetrics = {
  cardWidth: 216,
  cardHeight: 136,
  /** Separación horizontal entre hermanas. */
  siblingGap: 24,
  /** Separación horizontal entre tarjetas de subárboles distintos (primas). */
  subtreeGap: 44,
  /** Espacio vertical reservado para las ramas entre dos filas. */
  branchGap: 56,
  trunkHeight: 20,
  /** Separación entre dos árboles del bosque. */
  treeGap: 72,
  /** Separación antes de la zona de datos inconsistentes. */
  inconsistentGap: 160,
  /** Margen de la parcela alrededor de su árbol. */
  plotPadding: 14,
  /** Distancia del rótulo de la zona de datos inconsistentes bajo la línea de suelo. */
  labelOffset: 26,
} as const;

export const rowPitch = treeMetrics.cardHeight + treeMetrics.branchGap;

/** Borde superior de las tarjetas de una fila (la fila 0 es la de las raíces). */
export function rowTop(depth: number): number {
  return -treeMetrics.trunkHeight - treeMetrics.cardHeight - depth * rowPitch;
}

/** Rama desde el centro superior de la madre hasta el centro inferior de la hija. */
export function branchPath(x1: number, y1: number, x2: number, y2: number): string {
  const bend = (y1 - y2) * 0.55;
  return `M ${x1} ${y1} C ${x1} ${y1 - bend} ${x2} ${y2 + bend} ${x2} ${y2}`;
}

/** Las ramas se afinan con la profundidad, sin bajar de un mínimo legible. */
export function branchWidth(parentDepth: number): number {
  return Math.max(1.25, 2.5 - parentDepth * 0.4);
}

/**
 * Tronco de una raíz real: una figura rellena que se ensancha hacia la línea de suelo y se
 * abre en dos raíces cortas, desde el borde inferior de la tarjeta (`yTop`) hasta el suelo.
 */
export function trunkPath(x: number, yTop: number, yGround: number): string {
  const top = 1.75;
  const base = 4;
  const flare = 11;
  const h = Math.max(4, yGround - yTop);
  const curveStart = yGround - Math.min(10, h * 0.6);
  return [
    `M ${x - top} ${yTop}`,
    `L ${x + top} ${yTop}`,
    `L ${x + top} ${curveStart}`,
    `C ${x + top} ${yGround - 3} ${x + base} ${yGround} ${x + flare} ${yGround}`,
    `L ${x - flare} ${yGround}`,
    `C ${x - base} ${yGround} ${x - top} ${yGround - 3} ${x - top} ${curveStart}`,
    'Z',
  ].join(' ');
}

export interface CardPosition {
  x: number;
  y: number;
}

export interface TreeEdge {
  parentId: string;
  childId: string;
  parentDepth: number;
}

export interface TreePlot {
  rootId: string;
  kind: 'real' | 'visual';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface CardTreeLayout {
  /** Solo las tarjetas visibles (las de ramas plegadas no ocupan espacio). */
  cards: Map<string, CardPosition>;
  edges: TreeEdge[];
  plots: TreePlot[];
  /** Línea de suelo bajo los árboles reales; `null` si no hay ninguno. */
  ground: { x1: number; x2: number } | null;
  /** Rótulo de la zona de datos inconsistentes; `null` si no hay anomalías. */
  inconsistentZone: { x1: number; x2: number } | null;
  bounds: Bounds;
}

interface Contour {
  left: number[];
  right: number[];
}

export function layoutCardTree(tree: CardTree, collapsed: ReadonlySet<string> = new Set()): CardTreeLayout {
  const m = treeMetrics;
  const visibleChildren = (id: string): string[] =>
    collapsed.has(id) ? [] : (tree.byId.get(id)?.childIds ?? []);

  const cards = new Map<string, CardPosition>();
  const edges: TreeEdge[] = [];
  const plots: TreePlot[] = [];
  let cursor = 0;

  const placeTree = (rootId: string, kind: 'real' | 'visual') => {
    // Preorden iterativo de la parte visible del árbol.
    const preorder: string[] = [];
    const stack = [rootId];
    const seen = new Set<string>();
    while (stack.length > 0) {
      const id = stack.pop();
      if (id === undefined || seen.has(id)) continue;
      seen.add(id);
      preorder.push(id);
      const children = visibleChildren(id);
      for (let i = children.length - 1; i >= 0; i -= 1) stack.push(children[i]);
    }

    // Postorden (preorden invertido): contorno de cada subárbol y desplazamiento de cada
    // hija respecto a su madre.
    const contours = new Map<string, Contour>();
    const offset = new Map<string, number>();
    for (let i = preorder.length - 1; i >= 0; i -= 1) {
      const id = preorder[i];
      const children = visibleChildren(id).filter((c) => contours.has(c));
      if (children.length === 0) {
        contours.set(id, { left: [0], right: [0] });
        continue;
      }
      const first = contours.get(children[0]) as Contour;
      const acc: Contour = { left: [...first.left], right: [...first.right] };
      const childOffsets = [0];
      for (let c = 1; c < children.length; c += 1) {
        const next = contours.get(children[c]) as Contour;
        let shift = -Infinity;
        const shared = Math.min(acc.right.length, next.left.length);
        for (let d = 0; d < shared; d += 1) {
          const gap = d === 0 ? m.siblingGap : m.subtreeGap;
          shift = Math.max(shift, acc.right[d] + m.cardWidth + gap - next.left[d]);
        }
        childOffsets.push(shift);
        const depth = Math.max(acc.left.length, next.left.length);
        for (let d = 0; d < depth; d += 1) {
          if (d >= next.left.length) continue;
          const l = next.left[d] + shift;
          const r = next.right[d] + shift;
          if (d >= acc.left.length) {
            acc.left.push(l);
            acc.right.push(r);
          } else {
            acc.left[d] = Math.min(acc.left[d], l);
            acc.right[d] = Math.max(acc.right[d], r);
          }
        }
      }
      const center = (childOffsets[0] + childOffsets[childOffsets.length - 1]) / 2;
      children.forEach((childId, c) => offset.set(childId, childOffsets[c] - center));
      contours.set(id, {
        left: [0, ...acc.left.map((v) => v - center)],
        right: [0, ...acc.right.map((v) => v - center)],
      });
    }

    // Posiciones absolutas: el árbol empieza en `cursor`.
    const rootContour = contours.get(rootId) as Contour;
    const minLeft = Math.min(...rootContour.left);
    const maxRight = Math.max(...rootContour.right);
    const rootX = cursor - minLeft;
    const depthOf = new Map<string, number>([[rootId, 0]]);
    for (const id of preorder) {
      const depth = depthOf.get(id) ?? 0;
      const x = id === rootId ? rootX : (cards.get(tree.byId.get(id)?.drawnParentId ?? '')?.x ?? rootX) + (offset.get(id) ?? 0);
      cards.set(id, { x, y: rowTop(depth) });
      for (const childId of visibleChildren(id)) {
        depthOf.set(childId, depth + 1);
        edges.push({ parentId: id, childId, parentDepth: depth });
      }
    }

    const treeDepth = rootContour.left.length - 1;
    const x = cursor - m.plotPadding;
    const right = rootX + maxRight + m.cardWidth + m.plotPadding;
    const y = rowTop(treeDepth) - m.plotPadding;
    const bottom = kind === 'real' ? 0 : rowTop(0) + m.cardHeight + m.plotPadding;
    plots.push({ rootId, kind, x, y, width: right - x, height: bottom - y });
    cursor = rootX + maxRight + m.cardWidth + m.treeGap;
  };

  for (const rootId of tree.realRootIds) placeTree(rootId, 'real');
  if (tree.realRootIds.length > 0 && tree.visualRootIds.length > 0) {
    cursor += m.inconsistentGap - m.treeGap;
  }
  for (const rootId of tree.visualRootIds) placeTree(rootId, 'visual');

  const realPlots = plots.filter((p) => p.kind === 'real');
  const visualPlots = plots.filter((p) => p.kind === 'visual');
  const span = (list: TreePlot[]) =>
    list.length > 0
      ? { x1: list[0].x, x2: list[list.length - 1].x + list[list.length - 1].width }
      : null;

  const bounds: Bounds =
    plots.length > 0
      ? {
          minX: Math.min(...plots.map((p) => p.x)),
          maxX: Math.max(...plots.map((p) => p.x + p.width)),
          minY: Math.min(...plots.map((p) => p.y)),
          maxY: visualPlots.length > 0 ? m.labelOffset + 10 : 12,
        }
      : { minX: 0, minY: -1, maxX: 1, maxY: 0 };

  return {
    cards,
    edges,
    plots,
    ground: span(realPlots),
    inconsistentZone: span(visualPlots),
    bounds,
  };
}
