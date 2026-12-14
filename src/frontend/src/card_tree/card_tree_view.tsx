import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { type CardCategory, cardCategoryOf, categoryLabels } from './card_category';
import { ancestorPath, buildCardTree, type CardTree, descendantIds, type TreeIssue } from './card_tree_build';
import { CategoryIcon, WarningIcon } from './card_tree_icons';
import { type Bounds, branchPath, branchWidth, layoutCardTree, treeMetrics, trunkPath } from './card_tree_layout';
import { type CardFrame, type PlotFrame, type SceneFrame, useAnimatedScene, usePrefersReducedMotion } from './card_tree_motion';
import { type CardHighlight, CardTreeNode } from './card_tree_node';
import {
  type CardOffset,
  clampOffset,
  effectiveOffsets,
  isZeroOffset,
  type Point,
  resolveDrop,
  rootsOf,
  zeroOffset,
} from './card_tree_offsets';
import { centerView, fitZoom, useDevicePixelRatio, usePanZoom, zoomAround, zoomLimits } from './card_tree_pan_zoom';
import { useTreeTooltip } from './card_tree_tooltip';
import type { CardTreeNodeData } from './card_tree_types';

// Vista del árbol de proyecto de RF-ARB-07 (T4.1 · SLAC-8): un bosque de tareas con las
// raíces abajo y las ramas hacia arriba.
//
// Componente de presentación. Recibe la lista plana del árbol (contrato T3.1 v0.6, Sección 6)
// y no llama a la API. `CardTreeNodeData` es compatible con `CardNode` del contrato, así que
// la lista de la API se le podrá pasar tal cual. El plegado, la selección, el zoom, el
// arrastre del lienzo y el acomodo visual de tarjetas son interacciones locales: no cambian
// los datos recibidos ni se guardan.
//
// Integración prevista en T4.2 (Fredy), sin tocar el cálculo:
//   - `onCloseNode?: (node) => void` -> botón "Cerrar" de cada tarjeta.
//   - `errorMessage?: string | null` -> zona `.card-tree-alert`.
//   - `isLoading?: boolean`           -> clase `.card-tree--loading`.
export interface CardTreeViewProps {
  nodes: readonly CardTreeNodeData[];
  /**
   * Niveles que se muestran desplegados al abrir: 1 muestra las raíces y su primer nivel
   * de subtareas. Sin valor, todas las ramas empiezan desplegadas.
   */
  initialExpandedDepth?: number;
  /** T4.2: el boton "Cerrar" de cada tarjeta emite el nodo. Conectar con la API es T5.2. */
  onCloseNode?: (node: CardTreeNodeData) => void;
  /**
   * T5.2: notifica la tarjeta seleccionada en el tablero (o null al deseleccionar), para
   * que un contenedor externo actúe sobre ella. Opcional: no cambia la selección interna.
   */
  onSelectNode?: (id: string | null) => void;
  /** T4.2: mensaje de error/alerta a mostrar; null u omitido = sin alerta. */
  errorMessage?: string | null;
  /** T4.2: refleja el estado de carga en la vista. */
  isLoading?: boolean;
}

const transitionMs = 340;
/** Elementos que no inician el arrastre del lienzo. */
const interactiveSelector = '.card-tree-cards__item, .card-tree-overlay';
const panStep = 80;
/** Movimiento mínimo (px de pantalla) para que pulsar una tarjeta sea arrastrarla. */
const cardDragThreshold = 4;

const legendCategories: CardCategory[] = ['ABIERTO', 'BLOQUEADO', 'CERRADO'];
const legendModifier: Record<CardCategory, string> = { ABIERTO: 'open', BLOQUEADO: 'blocked', CERRADO: 'closed' };

function issueSummary(issues: TreeIssue[]): string {
  const cycles = issues.filter((i) => i.kind === 'cycle').length;
  const missing = issues.filter((i) => i.kind === 'missingParent').length;
  const duplicates = issues.filter((i) => i.kind === 'duplicateId').length;
  return [
    cycles > 0 ? `${cycles} ${cycles === 1 ? 'ciclo' : 'ciclos'}` : '',
    missing > 0 ? `${missing} ${missing === 1 ? 'tarjeta con padre ausente' : 'tarjetas con padre ausente'}` : '',
    duplicates > 0 ? `${duplicates} ${duplicates === 1 ? 'identificador repetido' : 'identificadores repetidos'}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

function collapsedForDepth(tree: CardTree, depth: number | undefined): Set<string> {
  const result = new Set<string>();
  if (depth === undefined) return result;
  for (const info of tree.byId.values()) {
    if (info.hasChildren && info.depth >= depth) result.add(info.node.id);
  }
  return result;
}

function allCollapsible(tree: CardTree): Set<string> {
  const result = new Set<string>();
  for (const info of tree.byId.values()) if (info.hasChildren) result.add(info.node.id);
  return result;
}

const shiftBounds = (b: Bounds, dx: number): Bounds => ({ ...b, minX: b.minX + dx, maxX: b.maxX + dx });

/** Borde superior visible de una tarjeta escalada desde su centro inferior. */
const cardTopOf = (f: CardFrame) => f.y + treeMetrics.cardHeight * (1 - f.scale);

interface CardDrag {
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  /** Acomodo que tenía la tarjeta al empezar. */
  start: CardOffset;
  moved: boolean;
}

export function CardTreeView({ nodes, initialExpandedDepth, onCloseNode, onSelectNode, errorMessage, isLoading }: CardTreeViewProps) {
  const tree = useMemo(() => buildCardTree(nodes), [nodes]);
  const roots = useMemo(() => rootsOf(tree), [tree]);
  const [collapsed, setCollapsed] = useState<Set<string>>(() => collapsedForDepth(tree, initialExpandedDepth));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // T5.2: avisa al contenedor externo de la tarjeta seleccionada, sin alterar la selección
  // interna. Solo notifica; si no se pasa onSelectNode, no hace nada.
  useEffect(() => {
    onSelectNode?.(selectedId);
  }, [selectedId, onSelectNode]);
  // Desplazamiento horizontal del mundo para que la tarjeta que se pliega o despliega no se
  // mueva en pantalla mientras el resto del árbol se reorganiza a su alrededor.
  const [worldShift, setWorldShift] = useState(0);
  // Acomodo visual de cada tarjeta (solo presentación; se pierde al recargar).
  const [offsets, setOffsets] = useState<Map<string, CardOffset>>(() => new Map());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const dpr = useDevicePixelRatio();

  const layout = useMemo(() => layoutCardTree(tree, collapsed), [tree, collapsed]);
  const bounds = useMemo(() => shiftBounds(layout.bounds, worldShift), [layout, worldShift]);

  // Escena sin acomodo: posiciones del layout y parcelas de cada árbol.
  const offsetScene = useMemo(() => {
    const base = new Map<string, Point>();
    for (const [id, p] of layout.cards) base.set(id, { x: p.x + worldShift, y: p.y });
    const plots = layout.plots.map((plot) => ({ ...plot, x: plot.x + worldShift }));
    return { tree, base, roots, plots };
  }, [tree, layout, worldShift, roots]);

  const placedOffsets = useMemo(
    () => effectiveOffsets(offsetScene, offsets, draggingId),
    [offsetScene, offsets, draggingId],
  );

  // Escena objetivo: posición de todas las tarjetas. Las ocultas se encogen sobre su
  // antecesor visible más cercano, justo encima de él, para que al desplegar "crezcan".
  const target = useMemo<SceneFrame>(() => {
    const cards = new Map<string, CardFrame>();
    for (const id of tree.order) {
      const position = offsetScene.base.get(id);
      if (position) {
        const offset = placedOffsets.get(id) ?? zeroOffset;
        cards.set(id, { x: position.x + offset.dx, y: position.y + offset.dy, scale: 1, opacity: 1 });
        continue;
      }
      let anchor = tree.byId.get(id)?.drawnParentId ?? null;
      while (anchor !== null && !offsetScene.base.has(anchor)) anchor = tree.byId.get(anchor)?.drawnParentId ?? null;
      const host = anchor !== null ? offsetScene.base.get(anchor) : undefined;
      const hostOffset = anchor !== null ? (placedOffsets.get(anchor) ?? zeroOffset) : zeroOffset;
      cards.set(id, {
        x: (host?.x ?? worldShift) + hostOffset.dx,
        y: (host?.y ?? 0) + hostOffset.dy - treeMetrics.cardHeight - 10,
        scale: 0.3,
        opacity: 0,
      });
    }
    // Cada parcela crece lo justo para abarcar las tarjetas de su árbol que se acomodaron.
    const plots = new Map<string, PlotFrame>();
    const pad = treeMetrics.plotPadding;
    for (const plot of offsetScene.plots) {
      let x1 = plot.x;
      let x2 = plot.x + plot.width;
      let y1 = plot.y;
      for (const [id, offset] of placedOffsets) {
        if (roots.get(id) !== plot.rootId) continue;
        const frame = cards.get(id);
        if (!frame || isZeroOffset(offset)) continue;
        x1 = Math.min(x1, frame.x - pad);
        x2 = Math.max(x2, frame.x + treeMetrics.cardWidth + pad);
        y1 = Math.min(y1, frame.y - pad);
      }
      plots.set(plot.rootId, { x: x1, y: y1, width: x2 - x1, height: plot.y + plot.height - y1 });
    }
    return { cards, plots };
  }, [tree, offsetScene, placedOffsets, roots, worldShift]);

  // Mientras se arrastra una tarjeta, la escena sigue al puntero sin animación.
  const scene = useAnimatedScene(target, reducedMotion || draggingId !== null ? 0 : transitionMs);

  // --- Selección -------------------------------------------------------------------------
  const selection = useMemo(() => {
    if (selectedId === null || !tree.byId.has(selectedId)) return null;
    return {
      id: selectedId,
      ancestors: ancestorPath(tree, selectedId),
      descendants: descendantIds(tree, selectedId),
    };
  }, [tree, selectedId]);
  const ancestorSet = useMemo(() => new Set(selection?.ancestors ?? []), [selection]);

  const highlightOf = (id: string): CardHighlight => {
    if (!selection) return 'none';
    if (id === selection.id) return 'selected';
    if (ancestorSet.has(id)) return 'ancestor';
    if (selection.descendants.has(id)) return 'descendant';
    return 'dimmed';
  };

  const edgeIsHighlighted = (childId: string) =>
    selection !== null && (childId === selection.id || ancestorSet.has(childId) || selection.descendants.has(childId));

  const toggleSelection = (id: string) => setSelectedId((current) => (current === id ? null : id));
  const clearSelection = useCallback(() => setSelectedId(null), []);

  // --- Plegado ---------------------------------------------------------------------------
  const toggleBranch = (id: string) => {
    const next = new Set(collapsed);
    const collapsing = !next.has(id);
    if (collapsing) next.add(id);
    else next.delete(id);
    const before = layout.cards.get(id);
    const after = layoutCardTree(tree, next).cards.get(id);
    if (before && after) setWorldShift((shift) => shift + (before.x - after.x));
    setCollapsed(next);
    // Si la selección queda dentro de la rama plegada, pasa a la tarjeta plegada.
    if (collapsing && selectedId !== null && descendantIds(tree, id).has(selectedId)) setSelectedId(id);
  };

  // --- Navegación ------------------------------------------------------------------------
  const viewportRef = useRef<HTMLDivElement>(null);
  const { view, size, smooth, isPanning, isMoving, setView, pointerHandlers } = usePanZoom({
    viewportRef,
    bounds,
    ignoreSelector: interactiveSelector,
    onBackgroundClick: clearSelection,
  });
  const { tooltipHandlers, tooltipElement, hideTooltip } = useTreeTooltip(viewportRef);

  // El tooltip se ancla a una posición de pantalla: si la escena se mueve, se oculta.
  useEffect(() => hideTooltip(), [view, layout, placedOffsets, hideTooltip]);

  const fitAll = useCallback(
    (animate: boolean, minK?: number) => setView(centerView(bounds, size, fitZoom(bounds, size, minK)), animate),
    [bounds, size, setView],
  );

  // Vista inicial: todo el bosque si cabe con un zoom legible; si no, se prioriza la
  // legibilidad (zoom mínimo 0,6) y se ancla a la izquierda y abajo, sobre las raíces.
  const initialized = useRef(false);
  useLayoutEffect(() => {
    if (initialized.current || size.width === 0) return;
    initialized.current = true;
    fitAll(false, 0.6);
  }, [size, fitAll]);

  // Si la distribución cambia (plegar o desplegar), se reajusta la vista para no perder
  // el bosque de vista, sin mover la cámara si no hace falta.
  // Solo reacciona a cambios de los límites del bosque; `view` se lee del render actual.
  useEffect(() => {
    if (initialized.current) setView(view, false);
  }, [bounds]);

  const zoomBy = (factor: number) => setView(zoomAround(view, factor, size.width / 2, size.height / 2), true);

  const centerForest = () => setView(centerView(bounds, size, view.k), true);

  const centerSelection = () => {
    if (!selection) return;
    const position = target.cards.get(selection.id);
    if (!position) return;
    const k = Math.min(zoomLimits.max, Math.max(view.k, 0.85));
    const cx = position.x + treeMetrics.cardWidth / 2;
    const cy = position.y + treeMetrics.cardHeight / 2;
    setView({ k, x: size.width / 2 - cx * k, y: size.height / 2 - cy * k }, true);
  };

  const expandAll = () => {
    setWorldShift(0);
    setCollapsed(new Set());
  };
  const collapseAll = () => {
    setWorldShift(0);
    setCollapsed(allCollapsible(tree));
    if (selectedId !== null) {
      const path = ancestorPath(tree, selectedId);
      if (path.length > 0) setSelectedId(path[0]);
    }
  };

  // Tras "Expandir todo" o "Contraer todo", se muestra el bosque completo.
  const pendingFit = useRef(false);
  useEffect(() => {
    if (!pendingFit.current) return;
    pendingFit.current = false;
    fitAll(true);
  }, [layout, fitAll]);

  const onViewportKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [panStep, 0],
      ArrowRight: [-panStep, 0],
      ArrowUp: [0, panStep],
      ArrowDown: [0, -panStep],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      setView({ ...view, x: view.x + move[0], y: view.y + move[1] }, true);
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(1.2);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / 1.2);
    } else if (event.key === '0') {
      event.preventDefault();
      fitAll(true);
    } else if (event.key === 'Escape') {
      hideTooltip();
      clearSelection();
    }
  };

  // --- Acomodo visual de tarjetas ----------------------------------------------------------
  // Arrastrar una tarjeta la desplaza un poco; arrastrar el fondo mueve el lienzo. Un clic
  // sin arrastre sigue seleccionando la tarjeta.
  const cardDrag = useRef<CardDrag | null>(null);
  const suppressClick = useRef(false);

  const onCardPointerDown = (id: string) => (event: ReactPointerEvent<HTMLLIElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as Element).closest('button')) return;
    if (!layout.cards.has(id) || cardDrag.current) return;
    suppressClick.current = false;
    cardDrag.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      start: offsets.get(id) ?? zeroOffset,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onCardPointerMove = (event: ReactPointerEvent<HTMLLIElement>) => {
    const drag = cardDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const sx = event.clientX - drag.startX;
    const sy = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.hypot(sx, sy) < cardDragThreshold) return;
      drag.moved = true;
      setDraggingId(drag.id);
    }
    const isRoot = tree.byId.get(drag.id)?.rootKind != null;
    const next = clampOffset({ dx: drag.start.dx + sx / view.k, dy: drag.start.dy + sy / view.k }, isRoot);
    setOffsets((current) => new Map(current).set(drag.id, next));
  };

  const endCardDrag = (event: ReactPointerEvent<HTMLLIElement>, cancelled: boolean) => {
    const drag = cardDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    cardDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!drag.moved) return;
    suppressClick.current = true;
    setOffsets((current) => {
      const desired = current.get(drag.id) ?? zeroOffset;
      const finalOffset = cancelled ? drag.start : resolveDrop(offsetScene, current, drag.id, desired, drag.start);
      const next = new Map(current);
      if (isZeroOffset(finalOffset)) next.delete(drag.id);
      else next.set(drag.id, finalOffset);
      return next;
    });
    setDraggingId(null);
  };

  const hasArrangement = placedOffsets.size > 0;
  const resetArrangement = () => setOffsets(new Map());

  const selectedInfo = selection ? tree.byId.get(selection.id) : undefined;
  const selectedRootKind = selection
    ? tree.byId.get(selection.ancestors[0] ?? selection.id)?.rootKind
    : undefined;

  // --- Dibujo ----------------------------------------------------------------------------
  const realPlots = layout.plots.filter((p) => p.kind === 'real').map((p) => scene.plots.get(p.rootId)).filter(Boolean) as PlotFrame[];
  const visualPlots = layout.plots.filter((p) => p.kind === 'visual').map((p) => scene.plots.get(p.rootId)).filter(Boolean) as PlotFrame[];
  const span = (list: PlotFrame[]) =>
    list.length > 0 ? { x1: list[0].x, x2: list[list.length - 1].x + list[list.length - 1].width } : null;
  const ground = span(realPlots);
  const zone = span(visualPlots);

  // La traslación del mundo se alinea con los píxeles reales de la pantalla: una capa
  // desplazada medio píxel se remuestrea y los bordes finos se ven borrosos. El estado de
  // la vista conserva el valor exacto; solo se redondea al dibujar.
  const snap = (value: number) => Math.round(value * dpr) / dpr;
  const worldClasses = [
    'card-tree-world',
    smooth && !reducedMotion ? 'is-smooth' : '',
    isMoving || isPanning ? 'is-moving' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={`card-tree${isLoading ? ' card-tree--loading' : ''}`} aria-label="Árbol de proyecto" aria-busy={isLoading ? true : undefined}>
      {errorMessage && (
        <div className="card-tree-alert" role="alert">
          {errorMessage}
        </div>
      )}
      <div className="card-tree-legend">
        <ul className="card-tree-legend__items">
          {legendCategories.map((category) => (
            <li key={category}>
              <span className={`card-tree-badge card-tree-badge--${legendModifier[category]}`}>
                <CategoryIcon category={category} />
                {categoryLabels[category]}
              </span>
            </li>
          ))}
        </ul>
        <p className="card-tree-legend__note">
          El estado se calcula con la columna y las subtareas directas pendientes. La columna
          se muestra como dato secundario.
        </p>
      </div>

      {tree.issues.length > 0 && (
        <p className="card-tree-notice" role="status">
          <WarningIcon />
          Datos inconsistentes en el árbol: {issueSummary(tree.issues)}. Se muestran aparte, en
          la zona «Datos inconsistentes».
        </p>
      )}

      {nodes.length === 0 ? (
        <p className="card-tree-empty">Este equipo todavía no tiene tarjetas.</p>
      ) : (
        <div
          ref={viewportRef}
          className={`card-tree-viewport${isPanning ? ' is-panning' : ''}${draggingId !== null ? ' is-arranging' : ''}`}
          tabIndex={0}
          role="region"
          aria-roledescription="lienzo del bosque de tareas"
          aria-label="Bosque de tareas. Arrastra el fondo para moverte, arrastra una tarjeta para acomodarla, usa la rueda o + y − para el zoom, las flechas para desplazarte y Escape para quitar la selección."
          onKeyDown={onViewportKeyDown}
          {...pointerHandlers}
          {...tooltipHandlers}
        >
          <div
            className={worldClasses}
            style={{ transform: `translate(${snap(view.x)}px, ${snap(view.y)}px) scale(${view.k})` }}
          >
            <svg className="card-tree-links" width="1" height="1" aria-hidden="true" focusable="false">
              {layout.plots.map((plot) => {
                const frame = scene.plots.get(plot.rootId);
                if (!frame) return null;
                return (
                  <rect
                    key={`plot-${plot.rootId}`}
                    className={`card-tree-plot card-tree-plot--${plot.kind}`}
                    x={frame.x}
                    y={frame.y}
                    width={frame.width}
                    height={frame.height}
                    rx={14}
                  />
                );
              })}
              {ground && <line className="card-tree-ground" x1={ground.x1} x2={ground.x2} y1={0} y2={0} />}
              {tree.realRootIds.map((rootId) => {
                const frame = scene.cards.get(rootId);
                if (!frame) return null;
                const x = frame.x + treeMetrics.cardWidth / 2;
                return (
                  <g key={`trunk-${rootId}`}>
                    <ellipse className="card-tree-trunk-shadow" cx={x} cy={1.5} rx={26} ry={3.5} />
                    <path
                      className={`card-tree-trunk${
                        selection ? (edgeIsHighlighted(rootId) ? ' is-highlighted' : ' is-dimmed') : ''
                      }`}
                      d={trunkPath(x, frame.y + treeMetrics.cardHeight, 0)}
                    />
                  </g>
                );
              })}
              {tree.order.flatMap((parentId) => {
                const info = tree.byId.get(parentId);
                const parent = scene.cards.get(parentId);
                if (!info || !parent) return [];
                return info.childIds.map((childId) => {
                  const child = scene.cards.get(childId);
                  if (!child || child.opacity < 0.02) return null;
                  const highlighted = edgeIsHighlighted(childId);
                  const classes = [
                    'card-tree-branch',
                    highlighted ? 'is-highlighted' : '',
                    selection && !highlighted ? 'is-dimmed' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <path
                      key={`branch-${parentId}-${childId}`}
                      className={classes}
                      d={branchPath(
                        parent.x + treeMetrics.cardWidth / 2,
                        cardTopOf(parent),
                        child.x + treeMetrics.cardWidth / 2,
                        child.y + treeMetrics.cardHeight,
                      )}
                      strokeWidth={branchWidth(info.depth) + (highlighted ? 0.75 : 0)}
                      opacity={Math.min(parent.opacity, child.opacity)}
                    />
                  );
                });
              })}
              {zone && (
                <text className="card-tree-zone-label" x={(zone.x1 + zone.x2) / 2} y={treeMetrics.labelOffset}>
                  Datos inconsistentes
                </text>
              )}
            </svg>

            {/* Orden del DOM: de la raíz a las hojas, aunque el dibujo crezca hacia arriba. */}
            <ol className="card-tree-cards">
              {tree.order.map((id) => {
                const info = tree.byId.get(id);
                const frame = scene.cards.get(id);
                if (!info || !frame) return null;
                const visible = layout.cards.has(id);
                const isCollapsed = collapsed.has(id) && info.hasChildren;
                const highlight = highlightOf(id);
                const isDragging = draggingId === id;
                const itemClasses = [
                  'card-tree-cards__item',
                  highlight === 'dimmed' ? 'is-dimmed' : '',
                  isCollapsed ? 'is-collapsed' : '',
                  isDragging ? 'is-dragging' : '',
                  placedOffsets.has(id) ? 'is-arranged' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <li
                    key={id}
                    className={itemClasses}
                    style={{
                      width: treeMetrics.cardWidth,
                      height: treeMetrics.cardHeight,
                      transform: `translate(${frame.x}px, ${frame.y}px) scale(${frame.scale})`,
                      opacity: frame.opacity,
                    }}
                    inert={!visible}
                    aria-hidden={!visible}
                    tabIndex={visible ? 0 : -1}
                    onPointerDown={onCardPointerDown(id)}
                    onPointerMove={onCardPointerMove}
                    onPointerUp={(event) => endCardDrag(event, false)}
                    onPointerCancel={(event) => endCardDrag(event, true)}
                    onClick={(event) => {
                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }
                      if ((event.target as Element).closest('button')) return;
                      toggleSelection(id);
                    }}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.stopPropagation();
                        toggleSelection(id);
                      }
                    }}
                  >
                    <CardTreeNode
                      info={info}
                      category={cardCategoryOf(info.node)}
                      highlight={highlight}
                      isCollapsed={isCollapsed}
                      onCloseNode={onCloseNode}
                    />
                    {info.hasChildren && (
                      <button
                        type="button"
                        className={`card-tree-toggle${isCollapsed ? ' is-collapsed' : ''}${
                          isCollapsed && info.descendantHasAnomaly ? ' has-anomaly' : ''
                        }`}
                        aria-expanded={!isCollapsed}
                        aria-label={
                          isCollapsed
                            ? `Desplegar la rama de ${info.node.title}: ${info.descendantCount} subtareas ocultas`
                            : `Plegar la rama de ${info.node.title}`
                        }
                        data-tooltip={
                          isCollapsed
                            ? `${info.descendantCount} subtareas ocultas en todos los niveles${
                                info.descendantHasAnomaly ? ', incluye datos inconsistentes' : ''
                              }`
                            : 'Plegar esta rama'
                        }
                        onClick={() => toggleBranch(id)}
                      >
                        {isCollapsed ? (
                          <>
                            {info.descendantHasAnomaly && <WarningIcon />}+{info.descendantCount}
                          </>
                        ) : (
                          '−'
                        )}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          {selection && selectedInfo && (
            <nav className="card-tree-overlay card-tree-breadcrumb" aria-label="Ruta de la tarjeta seleccionada">
              {selectedRootKind === 'missingParent' || selectedRootKind === 'cycle' ? (
                <span className="card-tree-tag card-tree-tag--anomaly">
                  <WarningIcon />
                  Datos inconsistentes
                </span>
              ) : null}
              <ol>
                {selection.ancestors.map((ancestorId) => {
                  const title = tree.byId.get(ancestorId)?.node.title ?? '';
                  return (
                    <li key={ancestorId}>
                      <button
                        type="button"
                        data-tooltip={title}
                        data-tooltip-when="truncated"
                        onClick={() => setSelectedId(ancestorId)}
                      >
                        {title}
                      </button>
                    </li>
                  );
                })}
                <li aria-current="true">
                  <span data-tooltip={selectedInfo.node.title} data-tooltip-when="truncated">
                    {selectedInfo.node.title}
                  </span>
                </li>
              </ol>
              <button
                type="button"
                className="card-tree-breadcrumb__clear"
                aria-label="Quitar la selección"
                data-tooltip="Quitar la selección (Esc)"
                onClick={clearSelection}
              >
                ×
              </button>
            </nav>
          )}

          <div className="card-tree-overlay card-tree-toolbar card-tree-toolbar--branches" role="toolbar" aria-label="Ramas">
            <button
              type="button"
              onClick={() => {
                pendingFit.current = true;
                expandAll();
              }}
            >
              Expandir todo
            </button>
            <button
              type="button"
              onClick={() => {
                pendingFit.current = true;
                collapseAll();
              }}
            >
              Contraer todo
            </button>
            <span className="card-tree-toolbar__divider" aria-hidden="true" />
            <button
              type="button"
              data-tooltip="Devolver las tarjetas acomodadas a su sitio"
              onClick={resetArrangement}
              disabled={!hasArrangement}
            >
              Restablecer distribución
            </button>
          </div>

          <div className="card-tree-overlay card-tree-toolbar card-tree-toolbar--view" role="toolbar" aria-label="Vista">
            <button
              type="button"
              aria-label="Alejar"
              data-tooltip="Alejar (−)"
              onClick={() => zoomBy(1 / 1.2)}
              disabled={view.k <= zoomLimits.min + 0.001}
            >
              −
            </button>
            <button
              type="button"
              className="card-tree-toolbar__zoom"
              data-tooltip="Volver al 100 %"
              aria-label={`Zoom ${Math.round(view.k * 100)} %. Volver al 100 %`}
              onClick={() => setView(zoomAround(view, 1 / view.k, size.width / 2, size.height / 2), true)}
            >
              {Math.round(view.k * 100)} %
            </button>
            <button
              type="button"
              aria-label="Acercar"
              data-tooltip="Acercar (+)"
              onClick={() => zoomBy(1.2)}
              disabled={view.k >= zoomLimits.max - 0.001}
            >
              +
            </button>
            <span className="card-tree-toolbar__divider" aria-hidden="true" />
            <button type="button" data-tooltip="Mostrar el bosque completo (0)" onClick={() => fitAll(true)}>
              Ajustar
            </button>
            <button type="button" data-tooltip="Centrar el bosque sin cambiar el zoom" onClick={centerForest}>
              Centrar
            </button>
            <button
              type="button"
              data-tooltip="Llevar la tarjeta seleccionada al centro"
              onClick={centerSelection}
              disabled={!selection}
            >
              Centrar selección
            </button>
          </div>

          <p className="card-tree-overlay card-tree-hint" aria-hidden="true">
            Arrastra el fondo para moverte · arrastra una tarjeta para acomodarla · rueda para el zoom · clic para ver su rama
          </p>

          {tooltipElement}
        </div>
      )}
    </section>
  );
}
