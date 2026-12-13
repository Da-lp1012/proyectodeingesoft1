// Único archivo del frontend que habla con la API. Rutas relativas: el proxy de Vite hace el resto.

export interface Item {
  id: number;
  title: string;
  createdAt: string;
}

export interface Health {
  status: string;
  api: 'up';
  database: 'up' | 'down';
  timestamp: string;
}

// /api/health responde 503 (con cuerpo JSON) cuando la base está caída; ese cuerpo también es útil.
// Si la API no responde, el proxy devuelve un error sin ese formato y aquí se lanza una excepción.
export async function getHealth(): Promise<Health> {
  const response = await fetch('/api/health');
  const body = (await response.json()) as Health;
  if (body.api !== 'up') throw new Error('Respuesta de salud inválida');
  return body;
}

export async function listItems(): Promise<Item[]> {
  const response = await fetch('/api/items');
  if (!response.ok) throw new Error('No se pudo cargar la lista');
  return (await response.json()) as Item[];
}

export async function createItem(title: string): Promise<Item> {
  const response = await fetch('/api/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) {
    // La API manda { error } en los 400; se muestra tal cual al usuario.
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'No se pudo guardar el mensaje');
  }
  return (await response.json()) as Item;
}

// ============================================================================
// RF-ARB-07 (T5.1) — Cliente HTTP y mensajes de error del árbol de tarjetas
// ============================================================================
//
// Responsable: Deisy Viviana Lara Sisa. Revisor: Hare Atehortua.
// Fuente: contrato de T3.1 (docs/design/03_Contratos_JSON_RF-ARB-07.md),
// secciones 4 (tipos), 6 (consulta del árbol), 7 (movimiento), 8 (catálogo de
// errores y reglas de interpretación del cliente) y 9 (ejemplos).
//
// IMPORTANTE — Lo que depende de una propuesta [Pn] o de una pregunta abierta [OQ-n] puede cambiar; se
// marca en el punto donde aplica. Todo lo que puede cambiar con poco costo está
// concentrado aquí (rutas en `apiRoutes`, códigos en `ErrorCode`, textos en
// `userMessages`) para que un ajuste del contrato toque un solo lugar.
//
// Qué NO hace T5.1: no integra estas funciones con los componentes visuales
// (eso es T5.2) y no modifica el backend ni los contratos.

// --- Tipos del contrato (Sección 4) -----------------------------------------

/** Columna de una tarjeta. Únicos valores válidos (contrato 4.1). */
export type Column = 'TO_DO' | 'IN_PROGRESS' | 'DONE';

/**
 * Una tarjeta en la respuesta del árbol (contrato 4.2).
 * `pendingChildrenCount` depende de [Propuesta P4]: su cálculo en el servidor
 * aún no está decidido. No debe actualizarse con el `pendingCount` de un
 * movimiento (contrato 4.4).
 */
export interface CardNode {
  id: string;
  parentId: string | null;
  title: string;
  column: Column;
  position: number;
  pendingChildrenCount: number;
}

/** Cuerpo de la petición de movimiento (contrato 4.3). */
export interface MoveCardRequest {
  targetColumn: Column;
  // Entero de 1 a 2 147 483 647 [Decisión del contrato, 7.3]. Cerrar = "DONE".
  position: number;
}

/** Resultado de un movimiento procesado (contrato 4.4). */
export interface MoveCardResponse {
  outcome: 'MOVED' | 'BLOCKED';
  // 0 si MOVED; 1 o más si BLOCKED. Con MOVED no describe las subtareas (4.4).
  pendingCount: number;
}

/**
 * Códigos de error de negocio (contrato 4.6).
 * Dependencias del contrato: 400/403 son [Propuesta P13]; 401 es [Propuesta P8]
 * y depende de OQ-1; el formato `{ code, error }` es [Propuesta P5]. Si P5 se
 * retira, el cliente dejaría de poder distinguir por `code`.
 */
export type ErrorCode = 'INVALID_INPUT' | 'UNAUTHENTICATED' | 'ACCESS_DENIED' | 'CARD_NOT_FOUND';

/** Cuerpo de los errores de negocio (contrato 4.5). */
export interface ErrorResponse {
  code: ErrorCode;
  // Descripción técnica. NO se muestra al usuario (contrato 4.5 y 8.3; RNF-USA-04).
  error: string;
}

// --- Rutas (contrato 6.1 y 7.1) ----------------------------------------------
//
// Prefijo `/api`: el proxy de Vite solo reenvía esas rutas (contrato 3).
// La ruta de la consulta del árbol es [Propuesta P2]; la del movimiento es
// [Decisión del contrato]. Si el contrato cambia una ruta, se edita solo aquí.
export const apiRoutes = {
  tree: (teamId: string) => `/api/teams/${encodeURIComponent(teamId)}/cards`,
  move: (teamId: string, cardId: string) =>
    `/api/teams/${encodeURIComponent(teamId)}/cards/${encodeURIComponent(cardId)}/move`,
} as const;

// --- Mensajes para el usuario (contrato 8.3; RNF-USA-04) ---------------------
//
// Lenguaje no técnico, El texto técnico `error` del servidor nunca se muestra.
// Son PROPUESTAS: los textos finales se
// aprueban en la revisión del PR.
//

export const userMessages = {
  // 400 INVALID_INPUT — contrato 8.1; D2 §1.1 ("indica el dato inválido").
  INVALID_INPUT: 'No pudimos procesar la acción porque algún dato no es válido. Revísalo e inténtalo de nuevo.',
  // 401 UNAUTHENTICATED — [Propuesta P8]; D2 §1.1 (mensaje que pida iniciar sesión).
  UNAUTHENTICATED: 'Tu sesión no está activa. Inicia sesión de nuevo para continuar.',
  // 403 ACCESS_DENIED — contrato 8.1: se limita al equipo (una tarjeta de otro
  // equipo es CARD_NOT_FOUND, no ACCESS_DENIED). D2 §1.1 ("informa que no tiene acceso").
  ACCESS_DENIED: 'No tienes acceso a este equipo.',
  // 404 CARD_NOT_FOUND — contrato 8.1; D2 §1.1 ("informa que ya no existe").
  CARD_NOT_FOUND: 'Esta tarjeta ya no existe. Actualiza el tablero para ver los cambios.',
  // Error genérico: respuesta de error no 5xx que no trae un `code` conocido,
  // o una 200 sin la forma del contrato (contrato 8.3, paso 4).
  GENERIC: 'No pudimos completar la acción. Inténtalo de nuevo.',
  // Fallo del servidor: solo con un código HTTP 5xx (contrato 8.3, paso 4).
  SERVER: 'Ocurrió un problema en el servidor. Inténtalo de nuevo en unos momentos.',
  // Fallo de red: el servidor no respondió (contrato 8.3, paso 1).
  NETWORK: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
} as const;

// Los 4 códigos del contrato (4.6). Se usa esta lista explícita, y no
// `code in userMessages`, para no aceptar claves ajenas al contrato 
const errorCodes: readonly ErrorCode[] = [
  'INVALID_INPUT',
  'UNAUTHENTICATED',
  'ACCESS_DENIED',
  'CARD_NOT_FOUND',
];

function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (errorCodes as readonly string[]).includes(value);
}

/**
 * Mensaje del bloqueo por RN-12. Texto propuesto, sujeto a
 * aprobación en el PR. Solo se llama con un `pendingCount` ya validado (≥ 1).
 */
export function moveCardMessage(pendingCount: number): string {
  const sufijo = pendingCount === 1 ? 'subtarea pendiente' : 'subtareas pendientes';
  return `No se puede cerrar: tiene ${pendingCount} ${sufijo}. La tarjeta vuelve a su columna.`;
}

// --- Resultados que consumen los componentes de React ------------------------
//
// Las funciones NO lanzan excepción ante errores de negocio ni ante el bloqueo:
// devuelven un resultado con un campo `status` que discrimina cada caso.
//
// Alcance en T5.1: se definen los TIPOS de estado (`RequestState`) y su valor
// inicial.
//
// Nombres de las props de estado de carga y de error: por acordar con T4.2
// (sugeridos `isLoading` y `errorMessage`). 

/** Resultado de consultar el árbol. */
export type TreeResult =
  | { status: 'ok'; cards: CardNode[] }
  | { status: 'error'; message: string };

/** Resultado de mover o cerrar una tarjeta. */
export type MoveCardResult =
  | { status: 'moved' }
  | { status: 'blocked'; pendingCount: number; message: string }
  | { status: 'error'; message: string };

/**
 * Tipos de estado de carga y error para un componente de React (contrato 10.4
 * y 10.5). Nombres por acordar con T4.2.
 */
export interface RequestState {
  isLoading: boolean;
  errorMessage: string | null;
}

export const initialRequestState: RequestState = { isLoading: false, errorMessage: null };

// --- Identificación temporal (contrato 3; ADR 0007) -------------------------
//
// En este incremento no hay login: toda petición se identifica con la cabecera
// `Authorization: Bearer <token>` (contrato 3, §6.6, §7.2; ADR 0007). El token
// es un token de desarrollo que el servidor mapea a un usuario de prueba.
//
// El token se lee de `import.meta.env.VITE_DEV_AUTH_TOKEN`, definido en la
// configuración local de entorno (no en el código ni en el repositorio).
//
// Nota: el contrato v0.6 no definía cómo obtiene el navegador este token; esa
// omisión es un pendiente de la definición original, no de T5.1 (ver documento
// 04, Sección 11.2, T5.1-Q6).
function devAuthToken(): string | undefined {
  const token = import.meta.env?.VITE_DEV_AUTH_TOKEN;
  return token ? token : undefined;
}

// Construye las cabeceras de una petición añadiendo `Authorization` si hay token.
function buildHeaders(base?: HeadersInit): Headers {
  const headers = new Headers(base);
  const token = devAuthToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return headers;
}

// --- Tiempo límite de las peticiones ----------------------------------------

const requestTimeoutMs = 10000;

/**
 * `fetch` con un tiempo límite y la cabecera `Authorization` del mecanismo
 * temporal (contrato 3; ADR 0007). Si se agota el tiempo, aborta la petición;
 * el `catch` de quien llama lo recibe como una excepción, igual que un fallo de
 * red.
 */
async function fetchWithTimeout(input: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    return await fetch(input, {
      ...init,
      headers: buildHeaders(init?.headers),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

// --- Interpretación de las respuestas (contrato 8.3) -------------------------

/**
 * Traduce un error HTTP (`!response.ok`) a un mensaje de usuario, decidiendo
 * por el `code` del cuerpo y no solo por el código HTTP.
 *
 * Reglas del paso 4 (contrato 8.3): sin un `code` conocido, el mensaje es
 * genérico, salvo que el código HTTP sea 5xx, en cuyo caso indica un fallo del
 * servidor. 
 *
 * Dependencia del contrato: si [Propuesta P5] retira `code`, ningún error
 * traería `code` y todos caerían en el paso 4; ya se contempla.
 */
async function httpErrorMessage(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { code?: unknown } | null;
  if (isErrorCode(body?.code)) {
    return userMessages[body.code];
  }
  // Sin `code` conocido: fallo del servidor solo si es 5xx; si no, genérico.
  return response.status >= 500 ? userMessages.SERVER : userMessages.GENERIC;
}

// Comprueba la forma completa de un nodo del árbol contra la Sección 4.2 del
// contrato: los seis campos, con sus tipos y restricciones. Una 200 cuya lista
// tenga un nodo que no cumpla esto se trata como error genérico (contrato 8.3).
// Validar los seis evita que un `parentId` o un `title` ausente llegue a T4.1
// como si fuera un dato real de una respuesta incompleta (corrección CV-2).
function isCardNode(value: unknown): value is CardNode {
  if (typeof value !== 'object' || value === null) return false;
  const node = value as Record<string, unknown>;
  return (
    typeof node.id === 'string' &&
    (node.parentId === null || typeof node.parentId === 'string') &&
    typeof node.title === 'string' &&
    (node.column === 'TO_DO' || node.column === 'IN_PROGRESS' || node.column === 'DONE') &&
    typeof node.position === 'number' &&
    Number.isInteger(node.position) &&
    node.position >= 1 &&
    typeof node.pendingChildrenCount === 'number' &&
    Number.isInteger(node.pendingChildrenCount) &&
    node.pendingChildrenCount >= 0
  );
}

/**
 * Consulta el árbol de tarjetas del equipo (contrato 6).
 * GET /api/teams/{teamId}/cards → lista de CardNode.
 */
export async function fetchTree(teamId: string): Promise<TreeResult> {
  let response: Response;
  try {
    response = await fetchWithTimeout(apiRoutes.tree(teamId));
  } catch {
    // `fetch` lanzó o se agotó el tiempo límite: el servidor no respondió
    // (contrato 8.3, paso 1).
    return { status: 'error', message: userMessages.NETWORK };
  }

  if (!response.ok) {
    return { status: 'error', message: await httpErrorMessage(response) };
  }

  // Respuesta correcta: se lee la lista. Una 200 que no sea una lista de nodos
  // con la forma mínima del contrato se trata como error genérico 
  try {
    const body = (await response.json()) as unknown;
    if (!Array.isArray(body) || !body.every(isCardNode)) {
      return { status: 'error', message: userMessages.GENERIC };
    }
    return { status: 'ok', cards: body };
  } catch {
    return { status: 'error', message: userMessages.GENERIC };
  }
}

/**
 * Mueve o cierra una tarjeta (contrato 7). Cerrar es `targetColumn: "DONE"`.
 * PATCH /api/teams/{teamId}/cards/{cardId}/move
 *
 * BLOCKED (RN-12) llega como HTTP 200 y NO es un error: el
 * cuerpo se lee también cuando `response.ok`, y se decide por `outcome`, no por
 * el código HTTP.
 */
export async function moveCard(
  teamId: string,
  cardId: string,
  request: MoveCardRequest,
): Promise<MoveCardResult> {
  let response: Response;
  try {
    response = await fetchWithTimeout(apiRoutes.move(teamId, cardId), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  } catch {
    // `fetch` lanzó o se agotó el tiempo límite: el servidor no respondió.
    return { status: 'error', message: userMessages.NETWORK };
  }

  if (!response.ok) {
    return { status: 'error', message: await httpErrorMessage(response) };
  }

  // Respuesta correcta (200): se decide por `outcome` (contrato 8.3, paso 2).
  let body: unknown;
  try {
    body = (await response.json()) as unknown;
  } catch {
    // 200 sin cuerpo legible: error genérico [Decisión del contrato, 8.3].
    return { status: 'error', message: userMessages.GENERIC };
  }

  // Se valida la forma del cuerpo contra la Sección 4.4, no solo `outcome`:
  // una 200 sin esa forma es un error genérico (contrato 8.3). `pendingCount`
  // debe ser un entero
  // `?? {}` evita reventar si el cuerpo de la 200 es JSON `null`: en ese caso
  // no cumple la Sección 4.4 y cae en el error genérico de más abajo.
  const parsed = (body ?? {}) as Partial<MoveCardResponse>;
  const pendingCount = parsed.pendingCount;
  const isInteger = typeof pendingCount === 'number' && Number.isInteger(pendingCount);

  if (parsed.outcome === 'BLOCKED' && isInteger && pendingCount >= 1) {
    // Resultado normal: la tarjeta vuelve a su columna y se muestra el conteo.
    // No se usa `pendingCount` para actualizar el árbol (contrato 4.4).
    return {
      status: 'blocked',
      pendingCount,
      message: moveCardMessage(pendingCount),
    };
  }

  if (parsed.outcome === 'MOVED' && isInteger && pendingCount >= 0) {
    return { status: 'moved' };
  }

  // 200 cuyo cuerpo no cumple la Sección 4.4 (outcome u `outcome`/`pendingCount`
  // inválidos): no cumple el contrato, error genérico.
  return { status: 'error', message: userMessages.GENERIC };
}
