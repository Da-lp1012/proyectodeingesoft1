import type { CardCategory } from './card_category';

// Iconos en línea (SVG), sin dependencias. Acompañan siempre a una etiqueta de texto:
// el estado nunca se comunica solo con color ni solo con el icono.

const iconProps = {
  width: 12,
  height: 12,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
};

export function CategoryIcon({ category }: { category: CardCategory }) {
  if (category === 'CERRADO') {
    return (
      <svg {...iconProps}>
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
      </svg>
    );
  }
  if (category === 'BLOQUEADO') {
    return (
      <svg {...iconProps}>
        <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
        <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
      </svg>
    );
  }
  return (
    <svg {...iconProps}>
      <circle cx="8" cy="8" r="5" />
    </svg>
  );
}

export function WarningIcon() {
  return (
    <svg {...iconProps}>
      <path d="M8 2.5 14 13H2Z" />
      <path d="M8 6.5v3" />
      <path d="M8 11.4v.1" />
    </svg>
  );
}
