import { useEffect, useRef, useState } from 'react';

// Animación de la escena del bosque (T4.1). Interpola en JavaScript la posición, la escala
// y la opacidad de cada tarjeta, y el tamaño de cada parcela, entre la distribución anterior
// y la nueva. Las ramas se dibujan a partir de las posiciones interpoladas, así que siempre
// siguen a sus tarjetas, en cualquier navegador (no depende de animar el atributo `d`).

export interface CardFrame {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

export interface PlotFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneFrame {
  cards: Map<string, CardFrame>;
  plots: Map<string, PlotFrame>;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

function interpolate(from: SceneFrame, to: SceneFrame, t: number): SceneFrame {
  const cards = new Map<string, CardFrame>();
  for (const [id, target] of to.cards) {
    const start = from.cards.get(id) ?? target;
    cards.set(id, {
      x: lerp(start.x, target.x, t),
      y: lerp(start.y, target.y, t),
      scale: lerp(start.scale, target.scale, t),
      opacity: lerp(start.opacity, target.opacity, t),
    });
  }
  const plots = new Map<string, PlotFrame>();
  for (const [id, target] of to.plots) {
    const start = from.plots.get(id) ?? target;
    plots.set(id, {
      x: lerp(start.x, target.x, t),
      y: lerp(start.y, target.y, t),
      width: lerp(start.width, target.width, t),
      height: lerp(start.height, target.height, t),
    });
  }
  return { cards, plots };
}

/** Devuelve la escena que hay que dibujar en cada fotograma mientras llega a `target`. */
export function useAnimatedScene(target: SceneFrame, durationMs: number): SceneFrame {
  const [frame, setFrame] = useState(target);
  const current = useRef(target);
  const raf = useRef(0);

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = current.current;
    if (durationMs <= 0 || from === target) {
      current.current = target;
      setFrame(target);
      return undefined;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const next = t >= 1 ? target : interpolate(from, target, easeOutCubic(t));
      current.current = next;
      setFrame(next);
      if (t < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [target, durationMs]);

  return frame;
}

/** `true` si el sistema pide reducir el movimiento (`prefers-reduced-motion`). */
export function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(query).matches
      : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia(query);
    const update = () => setReduced(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}
