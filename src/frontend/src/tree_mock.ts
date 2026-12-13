// ============================================================================
// TEMPORAL — Respuestas simuladas de RF-ARB-07 para la verificación de T5.1
// ============================================================================
//
// Archivo temporal. El backend de estas rutas aún no existe en `main` (contrato
// de T3.1, Secciones 4.5 y 10). Mientras tanto, estas respuestas simuladas
// permiten probar el cliente de `api.ts` sin servidor.
//
// Se basa SOLO en el contrato de T3.1 (docs/design/03_Contratos_JSON_RF-ARB-07.md):
//  - Árbol de ejemplo: Sección 6.6.
//  - Casos de movimiento y error: Secciones 7.7, 8 y 9.
//
// Si el contrato cambia, estos ejemplos se ajustan o el archivo se
// elimina cuando exista el backend real (T3.2). NO es código de producción y
// NO debe integrarse en la aplicación.
//
// Cómo se usa (prueba manual, no en producción):
//   1. `installTreeMock()` reemplaza `globalThis.fetch` por una versión que
//      responde según el contrato. Llamarlo UNA vez antes de usar el cliente.
//   2. Usar `fetchTree` / `moveCard` de `api.ts` con los identificadores de
//      `mockData`, que eligen qué caso simular (éxito, bloqueo, cada error,
//      fallo de red, etc.).
//   3. `uninstallTreeMock()` restaura el `fetch` original al terminar.
//
//   import { fetchTree, moveCard } from './api';
//   import { installTreeMock, uninstallTreeMock, mockData } from './tree_mock';
//
//   installTreeMock();
//   await fetchTree(mockData.teamA);                 // 200 con el árbol de 6.6
//   await moveCard(mockData.teamA, mockData.cardBlockedOne,
//                  { targetColumn: 'DONE', position: 2 }); // BLOCKED, pendingCount 1
//   uninstallTreeMock();
//
// La lista completa de identificadores (`cardMoved`, `card400`, `card404NoCode`,
// `networkDownTeam`, `noResponseTeam`, etc.) está al final del archivo, en
// `mockData`, con el caso que cubre cada uno.

import type { CardNode, ErrorResponse, MoveCardResponse } from './api';

// Árbol de la Sección 6.6 del contrato (equipo A).
const teamA = '0a000000-0000-4000-8000-00000000000a';

const sampleTree: CardNode[] = [
  {
    id: '0c000000-0000-4000-8000-000000000003',
    parentId: '0c000000-0000-4000-8000-000000000001',
    title: 'Escribir pruebas de RN-12',
    column: 'TO_DO',
    position: 1,
    pendingChildrenCount: 0,
  },
  {
    id: '0c000000-0000-4000-8000-000000000004',
    parentId: null,
    title: 'Preparar evidencias',
    column: 'TO_DO',
    position: 2,
    pendingChildrenCount: 0,
  },
  {
    id: '0c000000-0000-4000-8000-000000000001',
    parentId: null,
    title: 'Implementar RF-ARB-07',
    column: 'IN_PROGRESS',
    position: 1,
    pendingChildrenCount: 1,
  },
  {
    id: '0c000000-0000-4000-8000-000000000002',
    parentId: '0c000000-0000-4000-8000-000000000001',
    title: 'Definir contratos JSON',
    column: 'DONE',
    position: 1,
    pendingChildrenCount: 0,
  },
];

// Construye un `Response` JSON con el código HTTP indicado.
function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Describe cada caso simulado del ticket de T5.1. La clave `cardId` elige qué
 * respuesta devuelve el mock para un PATCH de movimiento.
 */
type MoveCase =
  | { kind: 'moved' }
  | { kind: 'blocked'; pendingCount: number }
  | { kind: 'error'; status: number; body: ErrorResponse }
  // Respuestas malformadas, para comprobar que el cliente responde con el
  // mensaje correcto (Required 1 y 2 de la revisión):
  | { kind: 'raw'; status: number; body: unknown };

// Identificadores ilustrativos para forzar cada caso del ticket y de la revisión.
const cases: Record<string, MoveCase> = {
  // Movimiento exitoso → 200 MOVED (contrato 7.7, E1).
  'mock-moved': { kind: 'moved' },
  // Bloqueo, una subtarea → 200 BLOCKED, pendingCount 1 (AC-ARB-07.1).
  '0c000000-0000-4000-8000-000000000001': { kind: 'blocked', pendingCount: 1 },
  // Bloqueo, varias → 200 BLOCKED, pendingCount 2 (AC-ARB-07.3).
  'mock-blocked-2': { kind: 'blocked', pendingCount: 2 },
  // 400 INVALID_INPUT (contrato 9.8).
  'mock-400': {
    kind: 'error',
    status: 400,
    body: { code: 'INVALID_INPUT', error: 'position debe ser un entero entre 1 y 2147483647' },
  },
  // 401 UNAUTHENTICATED (contrato 9.9, P8 decidida en v0.6).
  'mock-401': {
    kind: 'error',
    status: 401,
    body: { code: 'UNAUTHENTICATED', error: 'No hay una sesion activa' },
  },
  // 403 ACCESS_DENIED (contrato 9.10, P13 decidida en v0.6).
  'mock-403': {
    kind: 'error',
    status: 403,
    body: { code: 'ACCESS_DENIED', error: 'El usuario no es miembro del equipo' },
  },
  // 404 CARD_NOT_FOUND (contrato 9.11).
  'mock-404': {
    kind: 'error',
    status: 404,
    body: { code: 'CARD_NOT_FOUND', error: 'La tarjeta no existe en el equipo' },
  },
  // 404 sin `code`, como el NotFoundError del PR #27 (contrato 7.6): debe dar
  // mensaje GENÉRICO, no de servidor (Required 1).
  'mock-404-no-code': { kind: 'raw', status: 404, body: { error: 'La tarjeta no existe' } },
  // 500 de servidor: debe dar el mensaje de fallo del servidor (Required 1).
  'mock-500': { kind: 'raw', status: 500, body: { error: 'Error interno del servidor' } },
  // 200 BLOCKED con pendingCount inválido: debe dar error GENÉRICO (Required 2).
  'mock-blocked-cero': { kind: 'raw', status: 200, body: { outcome: 'BLOCKED', pendingCount: 0 } },
  'mock-blocked-undef': { kind: 'raw', status: 200, body: { outcome: 'BLOCKED' } },
  'mock-blocked-decimal': { kind: 'raw', status: 200, body: { outcome: 'BLOCKED', pendingCount: 1.5 } },
  // 200 con cuerpo JSON `null`: no cumple la Sección 4.4 → error GENÉRICO, sin
  // reventar (Required 1 de la revisión).
  'mock-200-null': { kind: 'raw', status: 200, body: null },
};

function moveResponse(cardId: string): Response {
  const c = cases[cardId] ?? ({ kind: 'moved' } as MoveCase);
  if (c.kind === 'moved') {
    return json({ outcome: 'MOVED', pendingCount: 0 } satisfies MoveCardResponse, 200);
  }
  if (c.kind === 'blocked') {
    return json({ outcome: 'BLOCKED', pendingCount: c.pendingCount } satisfies MoveCardResponse, 200);
  }
  if (c.kind === 'error') {
    return json(c.body, c.status);
  }
  return json(c.body, c.status);
}

let originalFetch: typeof globalThis.fetch | null = null;

// Última cabecera `Authorization` recibida por el mock (CV-1), o `null` si no
// llegó ninguna. Sirve para comprobar que el cliente envía el token.
export let lastAuthorizationHeader: string | null = null;

/**
 * Reemplaza `globalThis.fetch` por el mock. Una ruta que contenga `network-down`
 * simula un fallo de red (el `fetch` lanza); una que contenga `malformed-tree`
 * devuelve una 200 que no es una lista de nodos válida.
 */
export function installTreeMock(): void {
  if (originalFetch) return;
  originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input.toString();

    // Registra la cabecera `Authorization` recibida, para comprobar que el
    // cliente la envía (CV-1). Queda disponible en `lastAuthorizationHeader`.
    lastAuthorizationHeader = new Headers(init?.headers).get('Authorization');

    // Fallo de red simulado (contrato 8.3, paso 1).
    if (url.includes('network-down')) {
      throw new TypeError('Failed to fetch (simulado)');
    }

    // Servidor que acepta la conexión pero nunca responde: honra el `signal`
    // para que el tiempo límite de `fetchWithTimeout` aborte la petición.
    if (url.includes('no-response')) {
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    }

    // Árbol malformado: 200 cuyo cuerpo no cumple la Sección 4 (contrato 8.3).
    if (url.includes('malformed-tree') && url.endsWith('/cards')) {
      return json([{ foo: 1 }, null, 7], 200);
    }

    // Árbol con un nodo que no cumple la Sección 4.2 (CV-2): la lista es un
    // array de objetos, pero un nodo no tiene `title` ni `parentId` y trae
    // `position: 0` y `pendingChildrenCount: -1`. Debe tratarse como error
    // genérico, no aceptarse.
    if (url.includes('invalid-nodes-tree') && url.endsWith('/cards')) {
      return json(
        [
          {
            id: '0c000000-0000-4000-8000-000000000001',
            column: 'TO_DO',
            position: 0,
            pendingChildrenCount: -1,
          },
        ],
        200,
      );
    }

    // GET del árbol (contrato 6).
    if (url.endsWith('/cards') && (!init || init.method === undefined || init.method === 'GET')) {
      return json(sampleTree, 200);
    }

    // PATCH de movimiento (contrato 7): el cardId de la ruta elige el caso.
    if (url.includes('/cards/') && url.endsWith('/move') && init?.method === 'PATCH') {
      const match = url.match(/\/cards\/([^/]+)\/move$/);
      const cardId = match ? decodeURIComponent(match[1]) : '';
      return moveResponse(cardId);
    }

    // Cualquier otra ruta: 404 por defecto de NestJS (contrato 8.2), sin `code`.
    return json({ message: `Cannot ${init?.method ?? 'GET'} ${url}`, error: 'Not Found', statusCode: 404 }, 404);
  }) as typeof globalThis.fetch;
}

/** Restaura el `fetch` original. */
export function uninstallTreeMock(): void {
  if (originalFetch) {
    globalThis.fetch = originalFetch;
    originalFetch = null;
  }
}

/** Equipo e identificadores de ejemplo para las pruebas manuales. */
export const mockData = {
  teamA,
  cardMoved: 'mock-moved',
  cardBlockedOne: '0c000000-0000-4000-8000-000000000001',
  cardBlockedMany: 'mock-blocked-2',
  card400: 'mock-400',
  card401: 'mock-401',
  card403: 'mock-403',
  card404: 'mock-404',
  card404NoCode: 'mock-404-no-code',
  card500: 'mock-500',
  cardBlockedZero: 'mock-blocked-cero',
  cardBlockedUndefined: 'mock-blocked-undef',
  cardBlockedDecimal: 'mock-blocked-decimal',
  card200Null: 'mock-200-null',
  networkDownTeam: 'network-down',
  malformedTreeTeam: 'malformed-tree',
  noResponseTeam: 'no-response',
  invalidNodesTreeTeam: 'invalid-nodes-tree',
} as const;
