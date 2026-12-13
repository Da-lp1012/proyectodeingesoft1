import { type PointerEvent as ReactPointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import type { Bounds } from './card_tree_layout';

// Navegación libre del bosque (T4.1): arrastrar el fondo para moverse y rueda para acercar.
// Es solo presentación: mover o acercar el lienzo nunca cambia las tarjetas ni el árbol.
//
// La vista es una transformación del "mundo": pantalla = mundo * k + (x, y).

export interface View {
  x: number;
  y: number;
  k: number;
}

export interface Size {
  width: number;
  height: number;
}

export const zoomLimits = { min: 0.25, max: 2 } as const;

/** Margen de pantalla que el bosque debe ocupar siempre, para no perderlo de vista. */
const keepVisible = 96;
/** Movimiento mínimo (px) para considerar que el puntero arrastra y no hace clic. */
const dragThreshold = 4;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function clampView(view: View, bounds: Bounds, size: Size): View {
  const k = clamp(view.k, zoomLimits.min, zoomLimits.max);
  const xA = keepVisible - bounds.maxX * k;
  const xB = size.width - keepVisible - bounds.minX * k;
  const yA = keepVisible - bounds.maxY * k;
  const yB = size.height - keepVisible - bounds.minY * k;
  return {
    k,
    x: clamp(view.x, Math.min(xA, xB), Math.max(xA, xB)),
    y: clamp(view.y, Math.min(yA, yB), Math.max(yA, yB)),
  };
}

/**
 * Coloca el bosque en el centro con el zoom `k`. Si no cabe en alto, se ancla abajo para que
 * las raíces y la línea de suelo queden a la vista.
 */
export function centerView(bounds: Bounds, size: Size, k: number): View {
  const pad = 32;
  const zoom = clamp(k, zoomLimits.min, zoomLimits.max);
  const width = (bounds.maxX - bounds.minX) * zoom;
  const height = (bounds.maxY - bounds.minY) * zoom;
  const x =
    width <= size.width - 2 * pad
      ? (size.width - width) / 2 - bounds.minX * zoom
      : pad - bounds.minX * zoom;
  const y =
    height <= size.height - 2 * pad
      ? (size.height - height) / 2 - bounds.minY * zoom
      : size.height - pad - bounds.maxY * zoom;
  return { x, y, k: zoom };
}

/** Zoom que hace caber todo el bosque, sin pasar de `maxK` ni bajar de `minK`. */
export function fitZoom(bounds: Bounds, size: Size, minK: number = zoomLimits.min, maxK = 1): number {
  const pad = 32;
  const kx = (size.width - 2 * pad) / Math.max(1, bounds.maxX - bounds.minX);
  const ky = (size.height - 2 * pad) / Math.max(1, bounds.maxY - bounds.minY);
  return clamp(Math.min(kx, ky, maxK), Math.max(minK, zoomLimits.min), zoomLimits.max);
}

/** Zoom con un punto de referencia fijo en pantalla (el cursor o el centro). */
export function zoomAround(view: View, factor: number, cx: number, cy: number): View {
  const k = clamp(view.k * factor, zoomLimits.min, zoomLimits.max);
  const ratio = k / view.k;
  return { k, x: cx - (cx - view.x) * ratio, y: cy - (cy - view.y) * ratio };
}

interface PanZoomOptions {
  viewportRef: RefObject<HTMLDivElement | null>;
  bounds: Bounds;
  /** Selector de elementos que no deben iniciar el arrastre (tarjetas y controles). */
  ignoreSelector: string;
  /** Clic sobre el fondo, sin arrastre. */
  onBackgroundClick: () => void;
}

/** Duración de la transición suave de la vista (debe coincidir con `.card-tree-world.is-smooth`). */
export const smoothViewMs = 300;
/** Tiempo sin cambios de vista tras el que la escena se considera quieta. */
const settleMs = 180;

/**
 * `devicePixelRatio` actual. Cambia con el zoom del navegador y al pasar la ventana a otro
 * monitor; se usa para alinear la escena con los píxeles reales de la pantalla.
 */
export function useDevicePixelRatio(): number {
  const read = () => (typeof window !== 'undefined' && window.devicePixelRatio > 0 ? window.devicePixelRatio : 1);
  const [dpr, setDpr] = useState(read);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    // La consulta solo coincide con la densidad actual: al cambiar deja de coincidir, se
    // relee el valor y se vuelve a escuchar con la nueva densidad.
    let media = window.matchMedia(`(resolution: ${read()}dppx)`);
    const update = () => {
      media.removeEventListener('change', update);
      setDpr(read());
      media = window.matchMedia(`(resolution: ${read()}dppx)`);
      media.addEventListener('change', update);
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return dpr;
}

export function usePanZoom({ viewportRef, bounds, ignoreSelector, onBackgroundClick }: PanZoomOptions) {
  const [view, setViewState] = useState<View>({ x: 0, y: 0, k: 1 });
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [smooth, setSmooth] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  // La vista cambia ahora mismo (arrastre, rueda, pellizco o transición). Mientras dura, la
  // capa del bosque se acelera con `will-change`; al quedarse quieta se quita para que el
  // navegador la vuelva a dibujar a la escala final y el texto quede nítido.
  const [isMoving, setIsMoving] = useState(false);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const markMoving = useCallback((ms: number) => {
    setIsMoving(true);
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      setIsMoving(false);
    }, ms);
  }, []);

  useEffect(
    () => () => {
      if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    },
    [],
  );

  // Refs para que los manejadores nativos (rueda) lean siempre el valor actual.
  const viewRef = useRef(view);
  const boundsRef = useRef(bounds);
  const sizeRef = useRef(size);
  boundsRef.current = bounds;
  sizeRef.current = size;

  const applyView = useCallback(
    (next: View, animate: boolean) => {
      const clamped = clampView(next, boundsRef.current, sizeRef.current);
      const current = viewRef.current;
      viewRef.current = clamped;
      setSmooth(animate);
      setViewState(clamped);
      const changed = clamped.x !== current.x || clamped.y !== current.y || clamped.k !== current.k;
      if (changed) markMoving(animate ? smoothViewMs + 60 : settleMs);
    },
    [markMoving],
  );

  // Tamaño del área visible.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const measure = () => setSize({ width: viewport.clientWidth, height: viewport.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewportRef]);

  // Rueda: acercar o alejar con el cursor como referencia. Se registra como no pasiva para
  // poder evitar el desplazamiento de la página. Un gesto mayormente horizontal (típico de
  // un touchpad) desplaza en lugar de acercar.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? sizeRef.current.height : 1;
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      const current = viewRef.current;
      if (!event.ctrlKey && Math.abs(dx) > Math.abs(dy)) {
        applyView({ ...current, x: current.x - dx, y: current.y - dy }, false);
        return;
      }
      const rect = viewport.getBoundingClientRect();
      const factor = Math.exp(-dy * (event.ctrlKey ? 0.01 : 0.0015));
      applyView(zoomAround(current, factor, event.clientX - rect.left, event.clientY - rect.top), false);
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [viewportRef, applyView]);

  // Arrastre con Pointer Events (ratón, lápiz y táctil). Con dos dedos, pellizco para el zoom.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    | { kind: 'drag'; startX: number; startY: number; view: View; moved: boolean }
    | { kind: 'pinch'; distance: number; midX: number; midY: number; view: View }
    | null
  >(null);

  const localPoint = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const startGesture = () => {
    const list = [...pointers.current.values()];
    if (list.length === 1) {
      gesture.current = { kind: 'drag', startX: list[0].x, startY: list[0].y, view: viewRef.current, moved: false };
    } else if (list.length >= 2) {
      const [a, b] = list;
      gesture.current = {
        kind: 'pinch',
        distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        view: viewRef.current,
      };
    }
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as Element).closest(ignoreSelector)) return;
    pointers.current.set(event.pointerId, localPoint(event));
    event.currentTarget.setPointerCapture(event.pointerId);
    startGesture();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, localPoint(event));
    const g = gesture.current;
    if (!g) return;
    if (g.kind === 'drag') {
      const point = pointers.current.get(event.pointerId) as { x: number; y: number };
      const dx = point.x - g.startX;
      const dy = point.y - g.startY;
      if (!g.moved && Math.hypot(dx, dy) < dragThreshold) return;
      if (!g.moved) {
        g.moved = true;
        setIsPanning(true);
      }
      applyView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy }, false);
      return;
    }
    const [a, b] = [...pointers.current.values()];
    if (!a || !b) return;
    const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const zoomed = zoomAround(g.view, distance / g.distance, g.midX, g.midY);
    applyView({ ...zoomed, x: zoomed.x + (midX - g.midX), y: zoomed.y + (midY - g.midY) }, false);
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!pointers.current.has(event.pointerId)) return;
    const g = gesture.current;
    pointers.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!cancelled && g?.kind === 'drag' && !g.moved && pointers.current.size === 0) {
      onBackgroundClick();
    }
    if (pointers.current.size === 0) {
      gesture.current = null;
      setIsPanning(false);
    } else {
      startGesture();
    }
  };

  return {
    view,
    size,
    smooth,
    isPanning,
    isMoving,
    setView: applyView,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => endPointer(event, false),
      onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => endPointer(event, true),
    },
  };
}
