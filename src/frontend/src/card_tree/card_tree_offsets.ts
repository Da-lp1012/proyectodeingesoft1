import type { CardTree } from './card_tree_build';
import { treeMetrics } from './card_tree_layout';

// Acomodo visual de tarjetas (T4.1): el usuario puede arrastrar una tarjeta un poco para
// despejar la vista. Es solo presentación:
//   - no cambia los datos de la tarjeta (ni `parentId`, ni `position`, ni `column`), ni el
//     orden, ni la jerarquía, y no llama a la API;
//   - vive en el estado del componente y se pierde al recargar;
//   - las ramas se dibujan desde las posiciones finales, así que siguen unidas.
//
// Reglas para que el acomodo nunca rompa la lectura del árbol:
//   - el desplazamiento está acotado (`offsetLimits`): la tarjeta se queda cerca de su sitio;
//   - una raíz no baja: su tronco siempre llega a la línea de suelo;
//   - ninguna tarjeta se superpone con otra ni entra en la parcela de otro árbol;
//   - una hija siempre queda por encima de su madre, con espacio para la rama.

export interface CardOffset {
  dx: number;
  dy: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PlotRect {
  rootId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export const offsetLimits = { x: 96, y: 40 } as const;

/** Separación mínima entre dos tarjetas después de acomodarlas. */
const cardGap = 10;
/** Espacio vertical mínimo entre una madre y su hija para que la rama se lea. */
const branchClearance = 16;

export const zeroOffset: CardOffset = { dx: 0, dy: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Acota un desplazamiento. Las raíces no bajan para no separarse de la línea de suelo. */
export function clampOffset(offset: CardOffset, isRoot: boolean): CardOffset {
  return {
    dx: clamp(offset.dx, -offsetLimits.x, offsetLimits.x),
    dy: clamp(offset.dy, -offsetLimits.y, isRoot ? 0 : offsetLimits.y),
  };
}

export const isZeroOffset = (offset: CardOffset) => offset.dx === 0 && offset.dy === 0;

/** Raíz dibujada de cada tarjeta: identifica la parcela a la que pertenece. */
export function rootsOf(tree: CardTree): Map<string, string> {
  const result = new Map<string, string>();
  for (const id of tree.order) {
    let current = id;
    // `order` recorre desde las raíces, así que la madre ya está resuelta casi siempre.
    for (let guard = 0; guard <= tree.order.length; guard += 1) {
      const known = result.get(current);
      if (known !== undefined) {
        result.set(id, known);
        break;
      }
      const parent = tree.byId.get(current)?.drawnParentId ?? null;
      if (parent === null) {
        result.set(id, current);
        break;
      }
      current = parent;
    }
  }
  return result;
}

interface Scene {
  tree: CardTree;
  /** Posición de cada tarjeta visible sin acomodo (distribución del layout). */
  base: ReadonlyMap<string, Point>;
  roots: ReadonlyMap<string, string>;
  plots: readonly PlotRect[];
}

function rectsOverlap(a: Point, b: Point, gap: number): boolean {
  const w = treeMetrics.cardWidth;
  const h = treeMetrics.cardHeight;
  return a.x < b.x + w + gap && b.x < a.x + w + gap && a.y < b.y + h + gap && b.y < a.y + h + gap;
}

function overlapsPlot(p: Point, plot: PlotRect, gap: number): boolean {
  return (
    p.x < plot.x + plot.width + gap &&
    plot.x < p.x + treeMetrics.cardWidth + gap &&
    p.y < plot.y + plot.height + gap &&
    plot.y < p.y + treeMetrics.cardHeight + gap
  );
}

/** ¿Puede la tarjeta `id` estar en `p`, con el resto de tarjetas en `positions`? */
function fits(scene: Scene, id: string, p: Point, positions: ReadonlyMap<string, Point>, skip: string | null): boolean {
  const h = treeMetrics.cardHeight;
  for (const [otherId, other] of positions) {
    if (otherId === id || otherId === skip) continue;
    if (rectsOverlap(p, other, cardGap)) return false;
  }
  const info = scene.tree.byId.get(id);
  const parentId = info?.drawnParentId ?? null;
  const parent = parentId !== null && parentId !== skip ? positions.get(parentId) : undefined;
  if (parent && p.y + h > parent.y - branchClearance) return false;
  for (const childId of info?.childIds ?? []) {
    if (childId === skip) continue;
    const child = positions.get(childId);
    if (child && child.y + h > p.y - branchClearance) return false;
  }
  const ownRoot = scene.roots.get(id);
  for (const plot of scene.plots) {
    if (plot.rootId !== ownRoot && overlapsPlot(p, plot, 4)) return false;
  }
  return true;
}

const shifted = (p: Point, o: CardOffset): Point => ({ x: p.x + o.dx, y: p.y + o.dy });

/**
 * Desplazamientos que se pueden aplicar con la distribución actual. Plegar o desplegar una
 * rama cambia la distribución, y un acomodo que antes cabía puede dejar de caber: en ese
 * caso la tarjeta vuelve a su sitio (el acomodo guardado no se borra). La tarjeta que se
 * está arrastrando (`dragging`) se aplica siempre, acotada, y no bloquea a las demás.
 */
export function effectiveOffsets(
  scene: Scene,
  offsets: ReadonlyMap<string, CardOffset>,
  dragging: string | null,
): Map<string, CardOffset> {
  const positions = new Map(scene.base);
  const result = new Map<string, CardOffset>();
  for (const [id, offset] of offsets) {
    if (id === dragging) continue;
    const base = scene.base.get(id);
    if (!base || isZeroOffset(offset)) continue;
    const candidate = shifted(base, offset);
    if (fits(scene, id, candidate, positions, dragging)) {
      positions.set(id, candidate);
      result.set(id, offset);
    }
  }
  if (dragging !== null) {
    const offset = offsets.get(dragging);
    if (offset && scene.base.has(dragging)) result.set(dragging, offset);
  }
  return result;
}

/**
 * Desplazamiento final al soltar la tarjeta `id`: el deseado si cabe; si no, el más
 * cercano a él en la misma dirección que cabe; si ninguno cabe, el que tenía antes.
 * Siempre en píxeles enteros del mundo, para que la tarjeta no quede a medio píxel.
 */
export function resolveDrop(
  scene: Scene,
  offsets: ReadonlyMap<string, CardOffset>,
  id: string,
  desired: CardOffset,
  previous: CardOffset,
): CardOffset {
  const base = scene.base.get(id);
  if (!base) return previous;
  const others = new Map(offsets);
  others.delete(id);
  const placed = effectiveOffsets(scene, others, null);
  const positions = new Map(scene.base);
  for (const [otherId, offset] of placed) {
    const p = scene.base.get(otherId);
    if (p) positions.set(otherId, shifted(p, offset));
  }
  for (let step = 10; step >= 0; step -= 1) {
    const f = step / 10;
    const candidate = { dx: Math.round(desired.dx * f), dy: Math.round(desired.dy * f) };
    if (fits(scene, id, shifted(base, candidate), positions, null)) return candidate;
  }
  return previous;
}
