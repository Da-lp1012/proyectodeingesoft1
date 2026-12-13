import type { CardTreeColumn, CardTreeNodeData } from '../card_tree_types';

// TEMPORAL · Datos de la demo local de T4.1 (SLAC-8). No es código de producción: solo lo
// importa `tree_demo_main.tsx`, que carga `tree_demo.html`. Ni `app.tsx` ni `main.tsx` lo
// usan, y `vite build` no lo empaqueta (solo construye `index.html`).

/**
 * Una tarjeta de la demo, con la misma forma que `CardNode` del contrato (T3.1 Sección 4.2).
 * Incluye `position`, que la vista no usa, para que los escenarios sean copias literales de
 * los ejemplos del contrato y para comprobar que la vista acepta datos con esa forma.
 */
type DemoCard = CardTreeNodeData & { readonly position: number };

export interface DemoScenario {
  id: string;
  label: string;
  source: string;
  nodes: DemoCard[];
  /** Niveles desplegados al abrir el escenario; sin valor, todo desplegado. */
  initialExpandedDepth?: number;
}

// --- Escenario 1: copia literal del contrato T3.1 v0.6, Sección 9.2 -----------------------
// Dos raíces (R1 y R2), una nieta pendiente (N1) y los tres estados. R1 vale 2, no 3:
// la nieta N1 no cuenta para su abuela.
const contract92: DemoCard[] = [
  { id: '0d000000-0000-4000-8000-000000000105', parentId: '0d000000-0000-4000-8000-000000000101', title: 'Controlador', column: 'TO_DO', position: 1, pendingChildrenCount: 1 },
  { id: '0d000000-0000-4000-8000-000000000107', parentId: '0d000000-0000-4000-8000-000000000105', title: 'Pruebas en Postman', column: 'TO_DO', position: 2, pendingChildrenCount: 0 },
  { id: '0d000000-0000-4000-8000-000000000101', parentId: null, title: 'Entregar RF-ARB-07', column: 'IN_PROGRESS', position: 1, pendingChildrenCount: 2 },
  { id: '0d000000-0000-4000-8000-000000000111', parentId: null, title: 'Maqueta del árbol', column: 'IN_PROGRESS', position: 2, pendingChildrenCount: 1 },
  { id: '0d000000-0000-4000-8000-000000000106', parentId: '0d000000-0000-4000-8000-000000000101', title: 'Cliente HTTP', column: 'IN_PROGRESS', position: 3, pendingChildrenCount: 0 },
  { id: '0d000000-0000-4000-8000-000000000112', parentId: '0d000000-0000-4000-8000-000000000111', title: 'Estilos de estados', column: 'IN_PROGRESS', position: 4, pendingChildrenCount: 0 },
  { id: '0d000000-0000-4000-8000-000000000102', parentId: '0d000000-0000-4000-8000-000000000101', title: 'Tablas SQL', column: 'DONE', position: 1, pendingChildrenCount: 0 },
  { id: '0d000000-0000-4000-8000-000000000103', parentId: '0d000000-0000-4000-8000-000000000101', title: 'Contratos JSON', column: 'DONE', position: 2, pendingChildrenCount: 0 },
  { id: '0d000000-0000-4000-8000-000000000104', parentId: '0d000000-0000-4000-8000-000000000101', title: 'Revisión de diseño', column: 'DONE', position: 3, pendingChildrenCount: 0 },
];

// --- Escenario 2: copia literal del contrato T3.1 v0.6, Sección 6.6 -----------------------
// Q ("Preparar evidencias") es raíz y hoja a la vez.
const contract66: DemoCard[] = [
  { id: '0c000000-0000-4000-8000-000000000003', parentId: '0c000000-0000-4000-8000-000000000001', title: 'Escribir pruebas de RN-12', column: 'TO_DO', position: 1, pendingChildrenCount: 0 },
  { id: '0c000000-0000-4000-8000-000000000004', parentId: null, title: 'Preparar evidencias', column: 'TO_DO', position: 2, pendingChildrenCount: 0 },
  { id: '0c000000-0000-4000-8000-000000000001', parentId: null, title: 'Implementar RF-ARB-07', column: 'IN_PROGRESS', position: 1, pendingChildrenCount: 1 },
  { id: '0c000000-0000-4000-8000-000000000002', parentId: '0c000000-0000-4000-8000-000000000001', title: 'Definir contratos JSON', column: 'DONE', position: 1, pendingChildrenCount: 0 },
];

// --- Utilidades para los escenarios de demostración (no son del contrato) ----------------

interface DraftCard {
  key: string;
  parent: string | null;
  title: string;
  column: CardTreeColumn;
}

const columnOrder: Record<CardTreeColumn, number> = { TO_DO: 0, IN_PROGRESS: 1, DONE: 2 };

// Convierte borradores en tarjetas de la demo con un `pendingChildrenCount` coherente (solo subtareas
// directas fuera de DONE) y posiciones crecientes por columna.
function toNodes(drafts: DraftCard[], idPrefix: string, missing: Record<string, string> = {}): DemoCard[] {
  const idOf = (key: string) => missing[key] ?? `${idPrefix}${String(drafts.findIndex((d) => d.key === key) + 1).padStart(12, '0')}`;
  const nextPosition: Record<CardTreeColumn, number> = { TO_DO: 1, IN_PROGRESS: 1, DONE: 1 };
  return drafts.map((draft) => {
    const pendingChildrenCount = drafts.filter((d) => d.parent === draft.key && d.column !== 'DONE').length;
    const position = nextPosition[draft.column];
    nextPosition[draft.column] += 1;
    return {
      id: idOf(draft.key),
      parentId: draft.parent === null ? null : idOf(draft.parent),
      title: draft.title,
      column: draft.column,
      position,
      pendingChildrenCount,
    };
  });
}

// Orden del contrato (Sección 6.4): columna, luego posición, luego id.
function sortLikeContract(nodes: DemoCard[]): DemoCard[] {
  return [...nodes].sort(
    (a, b) =>
      columnOrder[a.column] - columnOrder[b.column] ||
      a.position - b.position ||
      a.id.localeCompare(b.id),
  );
}

// --- Escenario 3: bosque ampliado (datos de demostración) --------------------------------
// Seis raíces, hasta cuatro niveles y 40 tarjetas. "Encuestas del equipo" está en DONE con
// una subtarea pendiente (Sección 5.5): debe verse CERRADO con "1 pendiente".
const extendedDrafts: DraftCard[] = [
  { key: 'A', parent: null, title: 'Lanzamiento del módulo de chat', column: 'IN_PROGRESS' },
  { key: 'A1', parent: 'A', title: 'Diseño de canales', column: 'TO_DO' },
  { key: 'A1a', parent: 'A1', title: 'Permisos por canal', column: 'TO_DO' },
  { key: 'A1b', parent: 'A1', title: 'Nombres únicos por equipo', column: 'DONE' },
  { key: 'A1c', parent: 'A1', title: 'Canal general por defecto', column: 'IN_PROGRESS' },
  { key: 'A1c1', parent: 'A1c', title: 'Migración de equipos existentes', column: 'TO_DO' },
  { key: 'A2', parent: 'A', title: 'Modelo de mensajes', column: 'DONE' },
  { key: 'A2a', parent: 'A2', title: 'Tabla de mensajes', column: 'DONE' },
  { key: 'A2b', parent: 'A2', title: 'Índice por canal y fecha', column: 'DONE' },
  { key: 'A3', parent: 'A', title: 'Historial paginado de 50 en 50', column: 'IN_PROGRESS' },
  { key: 'A3a', parent: 'A3', title: 'Cursor de paginación', column: 'IN_PROGRESS' },
  { key: 'A3b', parent: 'A3', title: 'Carga de mensajes anteriores al hacer scroll', column: 'TO_DO' },
  { key: 'A4', parent: 'A', title: 'Notificaciones de mención', column: 'TO_DO' },
  { key: 'B', parent: null, title: 'Encuestas del equipo', column: 'DONE' },
  { key: 'B1', parent: 'B', title: 'Resultados anónimos', column: 'IN_PROGRESS' },
  { key: 'B2', parent: 'B', title: 'Cierre automático', column: 'DONE' },
  { key: 'C', parent: null, title: 'Etiquetas y habilidades', column: 'TO_DO' },
  { key: 'C1', parent: 'C', title: 'Vocabulario de etiquetas', column: 'TO_DO' },
  { key: 'C1a', parent: 'C1', title: 'Etiquetas por equipo', column: 'TO_DO' },
  { key: 'C1b', parent: 'C1', title: 'Paleta de ocho colores', column: 'DONE' },
  { key: 'C2', parent: 'C', title: 'Encuesta de habilidades', column: 'TO_DO' },
  { key: 'C3', parent: 'C', title: 'Niveles bueno, regular y malo', column: 'DONE' },
  { key: 'D', parent: null, title: 'Documentación de la entrega', column: 'IN_PROGRESS' },
  { key: 'D1', parent: 'D', title: 'Diagramas de secuencia', column: 'DONE' },
  { key: 'D2', parent: 'D', title: 'Modelo entidad-relación', column: 'DONE' },
  { key: 'D3', parent: 'D', title: 'Evidencias de RN-12', column: 'IN_PROGRESS' },
  { key: 'D3a', parent: 'D3', title: 'Capturas de AC-ARB-07.1 a AC-ARB-07.4', column: 'TO_DO' },
  { key: 'D3a1', parent: 'D3a', title: 'Cierre bloqueado con una pendiente', column: 'IN_PROGRESS' },
  { key: 'D3a2', parent: 'D3a', title: 'Petición directa desde Postman', column: 'TO_DO' },
  { key: 'D3b', parent: 'D3', title: 'Guion de la demostración', column: 'DONE' },
  { key: 'D4', parent: 'D', title: 'Actualizar diagrama 04', column: 'TO_DO' },
  { key: 'D5', parent: 'D', title: 'Revisión final de ADR', column: 'TO_DO' },
  { key: 'E', parent: null, title: 'Revisión de seguridad de la API', column: 'TO_DO' },
  { key: 'F', parent: null, title: 'Integración continua', column: 'IN_PROGRESS' },
  { key: 'F1', parent: 'F', title: 'Typecheck en cada PR', column: 'DONE' },
  { key: 'F2', parent: 'F', title: 'Pruebas del backend', column: 'DONE' },
  { key: 'F3', parent: 'F', title: 'Pruebas del frontend', column: 'TO_DO' },
  { key: 'F3a', parent: 'F3', title: 'Elegir herramienta', column: 'TO_DO' },
  { key: 'F3b', parent: 'F3', title: 'Pruebas del árbol', column: 'TO_DO' },
  { key: 'F3c', parent: 'F3', title: 'Pruebas del cliente HTTP', column: 'DONE' },
];

// --- Escenario 4: datos inconsistentes (datos de demostración) ---------------------------
// - Un árbol normal, para comparar.
// - Ciclo A <-> B con una hija S que aparece PRIMERO en la lista: S no debe convertirse en
//   raíz; la raíz de rescate debe ser B (primer integrante del ciclo en la lista).
// - Ciclo de tres nodos X -> Y -> Z -> X, con una hija W de Y.
// - Una tarjeta cuyo padre no está en la respuesta, con dos descendientes.
const inconsistentDrafts: DraftCard[] = [
  { key: 'R', parent: null, title: 'Árbol normal de referencia', column: 'IN_PROGRESS' },
  { key: 'R1', parent: 'R', title: 'Subtarea terminada', column: 'DONE' },
  { key: 'R2', parent: 'R', title: 'Subtarea pendiente', column: 'TO_DO' },
  { key: 'S', parent: 'A', title: 'S · hija del ciclo, aparece primero', column: 'TO_DO' },
  { key: 'B', parent: 'A', title: 'B · integrante del ciclo', column: 'IN_PROGRESS' },
  { key: 'A', parent: 'B', title: 'A · integrante del ciclo', column: 'IN_PROGRESS' },
  { key: 'X', parent: 'Z', title: 'X · ciclo de tres', column: 'TO_DO' },
  { key: 'Y', parent: 'X', title: 'Y · ciclo de tres', column: 'IN_PROGRESS' },
  { key: 'Z', parent: 'Y', title: 'Z · ciclo de tres', column: 'TO_DO' },
  { key: 'W', parent: 'Y', title: 'W · hija de Y', column: 'DONE' },
  { key: 'M', parent: 'GONE', title: 'M · su padre no está en la respuesta', column: 'IN_PROGRESS' },
  { key: 'M1', parent: 'M', title: 'M1 · hija de M', column: 'TO_DO' },
  { key: 'M2', parent: 'M1', title: 'M2 · nieta de M', column: 'TO_DO' },
];

export const demoScenarios: DemoScenario[] = [
  {
    id: 'contract-9-2',
    label: 'Contrato §9.2 · varias raíces y subtareas de segundo nivel',
    source: 'Copia literal del contrato T3.1 v0.6, Sección 9.2.',
    nodes: contract92,
  },
  {
    id: 'contract-6-6',
    label: 'Contrato §6.6 · raíz que también es hoja',
    source: 'Copia literal del contrato T3.1 v0.6, Sección 6.6.',
    nodes: contract66,
  },
  {
    id: 'extended',
    label: 'Bosque ampliado · 6 raíces y 40 tarjetas',
    source: 'Datos de demostración, no del contrato. Ordenados según la Sección 6.4.',
    nodes: sortLikeContract(toNodes(extendedDrafts, '0f000000-0000-4000-8000-')),
    // Raíces y primer nivel desplegados; los niveles más profundos empiezan plegados.
    initialExpandedDepth: 1,
  },
  {
    id: 'inconsistent',
    label: 'Datos inconsistentes · ciclos y padre ausente',
    source: 'Datos de demostración, no del contrato. El contrato no admite estos casos (Sección 6.3).',
    nodes: toNodes(inconsistentDrafts, '0e000000-0000-4000-8000-', {
      GONE: '0e000000-0000-4000-8000-00000000dead',
    }),
  },
];
