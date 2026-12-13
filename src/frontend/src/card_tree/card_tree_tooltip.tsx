import { type FocusEvent, type PointerEvent, type RefObject, useCallback, useEffect, useRef, useState } from 'react';

// Tooltip del bosque (T4.1). Sustituye al atributo `title`, cuyo cuadro nativo tapa las
// tarjetas, aparece aunque el texto se lea entero y no funciona con teclado.
//
// Uso: un elemento dentro del lienzo declara `data-tooltip="texto"`. Con
// `data-tooltip-when="truncated"` solo se muestra si el texto está recortado.
//   - Ratón: al pasar por encima, tras un breve retraso.
//   - Teclado: al enfocar el elemento (o una tarjeta, que muestra su título recortado).
//   - Se oculta al pulsar, al mover o acercar el lienzo y con Escape.
// Se dibuja en la capa fija del lienzo (no se escala con el bosque) y no recibe el puntero,
// así que nunca bloquea el arrastre. Es solo visual (`aria-hidden`): el mismo texto ya está
// en la etiqueta accesible de cada elemento.

interface TooltipState {
  text: string;
  x: number;
  y: number;
  placement: 'above' | 'below';
}

const hoverDelayMs = 450;
const edgeMargin = 12;

function isTruncated(el: HTMLElement): boolean {
  return el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
}

function tooltipTarget(start: EventTarget | null, container: HTMLElement | null): HTMLElement | null {
  if (!(start instanceof Element) || !container) return null;
  const el = start.closest<HTMLElement>('[data-tooltip]');
  return el && container.contains(el) ? el : null;
}

export function useTreeTooltip(viewportRef: RefObject<HTMLDivElement | null>) {
  const [tip, setTip] = useState<TooltipState | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  };

  const hide = useCallback(() => {
    clearTimer();
    anchor.current = null;
    setTip(null);
  }, []);

  useEffect(() => clearTimer, []);

  const show = (el: HTMLElement, delay: number) => {
    const text = el.dataset.tooltip;
    if (!text) return;
    if (el.dataset.tooltipWhen === 'truncated' && !isTruncated(el)) {
      hide();
      return;
    }
    anchor.current = el;
    clearTimer();
    timer.current = setTimeout(() => {
      timer.current = null;
      const viewport = viewportRef.current;
      if (!viewport || anchor.current !== el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      const v = viewport.getBoundingClientRect();
      const half = Math.min(150, v.width / 2);
      const x = Math.min(Math.max(r.left + r.width / 2 - v.left, half + edgeMargin), v.width - half - edgeMargin);
      const above = r.top - v.top > 56;
      setTip({
        text,
        x: Math.round(x),
        y: Math.round(above ? r.top - v.top - 8 : r.bottom - v.top + 8),
        placement: above ? 'above' : 'below',
      });
    }, delay);
  };

  const handlers = {
    onPointerOver: (event: PointerEvent<HTMLDivElement>) => {
      // Solo con el ratón y sin botones pulsados: durante un arrastre no se muestra.
      if (event.pointerType !== 'mouse' || event.buttons !== 0) return;
      const el = tooltipTarget(event.target, viewportRef.current);
      if (el === anchor.current) return;
      if (el) show(el, hoverDelayMs);
      else hide();
    },
    onPointerLeave: hide,
    onPointerDownCapture: hide,
    onFocus: (event: FocusEvent<HTMLDivElement>) => {
      const target = event.target;
      if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
      const el = target.classList.contains('card-tree-cards__item')
        ? target.querySelector<HTMLElement>('[data-tooltip-when="truncated"]')
        : tooltipTarget(target, viewportRef.current);
      if (el) show(el, 0);
      else hide();
    },
    onBlur: hide,
  };

  const element = tip ? (
    <div
      className={`card-tree-tooltip card-tree-tooltip--${tip.placement}`}
      style={{ left: tip.x, top: tip.y }}
      aria-hidden="true"
    >
      {tip.text}
    </div>
  ) : null;

  return { tooltipHandlers: handlers, tooltipElement: element, hideTooltip: hide };
}
