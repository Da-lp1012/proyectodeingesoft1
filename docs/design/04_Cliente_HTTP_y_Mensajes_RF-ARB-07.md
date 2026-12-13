# Slackless — Cliente HTTP y mensajes de error de RF-ARB-07 (T5.1)

## 0. Metadatos

|                         |                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------|
| **Ticket**              | T5.1 (Jira) — Redactar mensajes de error de UI e implementar el cliente HTTP en `src/frontend/src/api.ts` |
| **Autora**              | Deisy Viviana Lara Sisa, responsable de T5.1 |
| **Revisión y aprobación** | Hare Zeiyiukuin Atehortua Rincon, revisor. Su aprobación en el Pull Request cierra T5.1 (Sección 12) |
| **Frente**              | F4 y F5 (Frontend Lógica) |
| **Depende de**          | T3.1 (contrato JSON). **Bloquea a:** T5.2 |
| **Estado**              | Candidato, pendiente de la aprobación del revisor. Estado de cada sección en la tabla siguiente |
| **Ubicación**           | `docs/design/04_Cliente_HTTP_y_Mensajes_RF-ARB-07.md`|
| **Código de referencia**| `src/frontend/src/api.ts` (bloque "RF-ARB-07 (T5.1)") y `src/frontend/src/tree_mock.ts` (temporal). Verificado con `npm run typecheck` sobre la configuración de `src/frontend` |
| **Relación con el contrato de T3.1** | Este documento registra la implementación del cliente HTTP y los mensajes de usuario. **No** modifica el contrato de T3.1 ni el diseño. Se desarrolla contra el contrato **v0.6 (aprobado por la revisora)**, en el que P2, P3, P4, P5, P8, P13 y P14 pasaron de propuesta a decisión, y la identificación temporal con tokens de desarrollo (ADR 0007) quedó en la Sección 3 |

**Estado por sección**

| Sección | Estado | Ya definido | Depende de decisiones pendientes del contrato T3.1 |
|---|---|---|---|
| 0. Metadatos | Candidato | Autoría, revisión, ubicación | Aprobación del revisor |
| 1. Alcance | Candidato | Las dos operaciones y los estados de React | — |
| 2. Fuentes y trazabilidad | Candidato | Fuentes del repositorio y su orden de prevalencia | Aceptación del contrato de T3.1 |
| 3. Convenciones | Candidato | Nomenclatura (ADR 0004), español, un solo lugar para rutas/códigos/textos | — |
| 4. Tipos del cliente | Candidato | `Column`, `CardNode` (seis campos validados), `MoveCardRequest`, `MoveCardResponse`, `ErrorResponse`, `ErrorCode` | — (P4, P5, P13, P8 decididos en v0.6) |
| 5. Interpretación de respuestas | Candidato | Reglas de la Sección 8.3 del contrato aplicadas en el código | — |
| 6. Mensajes de usuario | Candidato | Textos propuestos, sin códigos ni términos técnicos | Textos finales aprobados en el PR |
| 7. Estados para React | Candidato | `TreeResult`, `MoveCardResult`, `RequestState` (tipos; el hook es T5.2) | Nombres de props por acordar con T4.2 |
| 8. Funciones del cliente | Candidato | `fetchTree`, `moveCard`, cabecera `Authorization` (ADR 0007) | Configuración del token: `.env` y `docker-compose` (T5.1-Q6) |
| 9. Ejemplos y verificación | Candidato | 9 casos del ticket y 10 de regresión, verificados con respuestas simuladas | — |
| 10. Correspondencia con el contrato | Candidato | Cómo cumple la Sección 10.5 del contrato | — |
| 11. Propuestas y preguntas abiertas | Candidato | Dependencias del contrato y preguntas de esta tarea | Resolución en el contrato y acuerdo con T4.2 |
| 12. Aprobaciones y cambios | Candidato | Historial | Aprobación del revisor |

*Ninguna sección está aprobada hasta que el revisor apruebe el PR (Sección 12).*

**Marcas usadas en este documento** (heredadas del contrato de T3.1)

| Marca | Significado |
|---|---|
| **[Contrato]** | Definido por el contrato de T3.1 (`docs/design/03_Contratos_JSON_RF-ARB-07.md`) |
| **[Propuesta Pn]** | Depende de una propuesta del contrato de T3.1 aún no aprobada (Sección 11 del contrato) |
| **[Pendiente OQ-n]** | Depende de una pregunta abierta del contrato de T3.1 |
| **[T5.1]** | Decisión de esta tarea, dentro de lo que el contrato deja a la interfaz |
| **[Por acordar]** | Supuesto que debe confirmarse con otra persona del equipo |
| **[Planificación]** | Texto de planificación del equipo (Jira), no versionado en el repositorio |

---

## 1. Alcance

**Incluye:**

- Funciones tipadas en `src/frontend/src/api.ts` para **consultar el árbol** de tarjetas y para **mover o cerrar** una tarjeta (contrato Secciones 6 y 7).
- Manejo de: `outcome` MOVED y BLOCKED (el bloqueo responde HTTP 200 y **no** es un error), errores con `code` y sin `code`, y fallo de red (contrato Sección 8).
- Envío de la cabecera `Authorization: Bearer <token>` del mecanismo temporal de desarrollo (contrato §3, §6.6, §7.2; ADR 0007), con el token tomado de la configuración local de entorno.
- Estados de carga y de error disponibles para los componentes de React.
- Los textos de usuario para cada escenario, sin códigos ni términos técnicos.

**No incluye:**

| Tema | Motivo |
|---|---|
| Integrar las funciones con los componentes visuales | Es T5.2. Este documento y el código no tocan `app.tsx` ni crean componentes |
| Backend, contratos y diseño | T5.1 solo modifica código de frontend (ticket). No se tocan |
| Un corredor de pruebas en el frontend | El frontend no tiene uno; no se añade sin acordarlo con otros miembros. La verificación es `npm run typecheck` y una prueba manual con respuestas simuladas |
| El evento en tiempo real (P9 del contrato) | Queda fuera del contrato en este incremento; no afecta a estas funciones HTTP |

---

## 2. Fuentes y trazabilidad

### 2.1 Fuentes (del repositorio)

| Fuente | Uso en T5.1 |
|---|---|
| `docs/design/03_Contratos_JSON_RF-ARB-07.md` (contrato de T3.1, v0.6) | Rutas, tipos, catálogo de errores, cabecera `Authorization` (§3, §6.6, §7.2) y reglas de interpretación del cliente (Secciones 4 a 9 del contrato) |
| `docs/adr/0007_Autenticacion_Temporal_Dev.md` | Identificación temporal con tokens de desarrollo en `Authorization: Bearer <token>`; el cliente web interpreta `UNAUTHENTICATED`/`ACCESS_DENIED` (reparto de la primera entrega) |
| `docs/design/01_Architectural_and_Detailed_Design.md` (D1) | `CardMoveService` no conoce HTTP; `BoardController` arma la respuesta |
| `docs/design/02_Interaction_and_Data_Design.md` (D2 §1.1) | Qué comunica la interfaz en cada resultado (MOVED, BLOCKED, INVALID_INPUT, ACCESS_DENIED, CARD_NOT_FOUND) |
| `docs/requerimientos/RF-ARB-07.md` | AC-ARB-07.1 a .4, RN-12, RN-13 y el mensaje "Tiene n subtareas pendientes" |
| `docs/requerimientos/srs/rnf.md` (RNF-USA-04) | Los mensajes visibles dicen qué pasó y qué hacer, en lenguaje no técnico, sin códigos ni trazas |
| `docs/adr/0004_Convencion_Nomenclatura_Implementacion.md` | Nomenclatura (archivos `snake_case`, tipos `PascalCase`, funciones/variables `camelCase`) |
| `docs/adr/0005_Estructura_Codigo_Fuente.md` | El código vivo está en `src/`, no en `docs/walking-skeleton/` |
| `src/frontend/src/api.ts` | Archivo que se extiende; convenciones del walking skeleton (rutas `/api`, JSON, español) |

---

## 3. Convenciones

| Aspecto | Regla aplicada | Respaldo |
|---|---|---|
| Nombres de archivo | `snake_case`: el archivo nuevo temporal es `tree_mock.ts` | ADR 0004 |
| Tipos | `PascalCase`: `Column`, `CardNode`, `MoveCardRequest`, `MoveCardResponse`, `ErrorResponse`, `ErrorCode`, `TreeResult`, `MoveCardResult`, `RequestState` | ADR 0004 |
| Funciones y variables | `camelCase`: `fetchTree`, `moveCard`, `moveCardMessage`, `userMessages`, `apiRoutes` | ADR 0004 |
| Idioma de los identificadores | Inglés para el código (como el resto del repositorio: `fetchTree`, `userMessages`, `apiRoutes`), igual que el `api.ts` existente. Los textos visibles y los comentarios, en español | ADR 0004; coherencia con `api.ts` |
| Comentarios | En español, como el resto del código | Criterio de la tarea |
| Rutas | Relativas con prefijo `/api`; el proxy de Vite reenvía al backend | Contrato 3; `api.ts` |
| Un solo lugar en caso de cambio | Rutas en `apiRoutes`, códigos en `ErrorCode`, textos en `userMessages` | - |

---

## 4. Tipos del cliente (contrato Sección 4)

Reflejan el JSON del contrato, no las clases internas del backend.

| Tipo | Campos | Dependencia del contrato |
|---|---|---|
| `Column` | `'TO_DO' \| 'IN_PROGRESS' \| 'DONE'` | Contrato 4.1 (valores cerrados) |
| `CardNode` | `id`, `parentId: string \| null`, `title`, `column`, `position`, `pendingChildrenCount` | `pendingChildrenCount` **[Decisión P4 en v0.6]** (lo calcula el servidor; el cliente solo lo recibe) |
| `MoveCardRequest` | `targetColumn`, `position` (1 a 2 147 483 647) | Contrato 4.3, 7.3 |
| `MoveCardResponse` | `outcome: 'MOVED' \| 'BLOCKED'`, `pendingCount` | Contrato 4.4 (BLOCKED es HTTP 200) |
| `ErrorResponse` | `code: ErrorCode`, `error: string` (técnico, no se muestra) | Formato `{ code, error }` **[Decisión P5 en v0.6]** |
| `ErrorCode` | `INVALID_INPUT` (400), `UNAUTHENTICATED` (401), `ACCESS_DENIED` (403), `CARD_NOT_FOUND` (404) | 400/403 **[Decisión P13 en v0.6; ADR 0007]**, 401 **[Decisión P8 en v0.6; ADR 0007]**, 404 por el ticket |

*La petición no incluye `userId` (sale de la sesión), ni `teamId` ni `cardId` (van en la ruta). El cliente no envía los valores internos de la base (`por_hacer`, etc.): solo los de `Column`.*

---

## 5. Interpretación de las respuestas (contrato Sección 8.3)

El cliente aplica, en este orden, las reglas del contrato:

| Paso | Condición | Qué hace el cliente | Dónde |
|---|---|---|---|
| 1 | `fetch` lanza una excepción, o se agota el tiempo límite (`AbortController`, 10 s) | Resultado `error` con el mensaje de conexión (`NETWORK`) | `fetchTree`/`moveCard`, bloque `catch`; `fetchWithTimeout` |
| 2 | `response.ok` (HTTP 200) | Consulta: valida y lee la lista de `CardNode`. Movimiento: lee y **valida** el cuerpo (Sección 4.4) y decide por `outcome` | ídem |
| 3 | `!response.ok` y el cuerpo trae uno de los 4 `code` del contrato | Mensaje específico para ese `code` | `httpErrorMessage` |
| 4 | `!response.ok` sin un `code` del contrato (ausente, desconocido o cuerpo no-JSON) | `SERVER` **solo si** `response.status >= 500`; en los demás casos, `GENERIC` | `httpErrorMessage` |

Reglas adicionales cumplidas:

- **Toda petición lleva la cabecera `Authorization`** cuando hay token (contrato §3, §6.6, §7.2; ADR 0007). `fetchWithTimeout` añade `Authorization: Bearer <token>` a `fetchTree` y `moveCard`; el token sale de `import.meta.env.VITE_DEV_AUTH_TOKEN` (configuración local, fuera del código). Si no hay token, no se envía la cabecera y el servidor responde según corresponda (401 cuando el guard esté activo). Detalle en la Sección 8.3.
- **El texto `error` del servidor nunca se muestra**; el cliente usa `code`.
- **El paso 4 distingue 5xx de lo demás**; un error 4xx sin `code` (por ejemplo, el `NotFoundError` del PR #27, que responde 404 sin `code`, contrato 7.6) da el mensaje genérico `GENERIC`, no el de fallo del servidor. `SERVER` queda reservado a `response.status >= 500`.
- **La guardia de `code` usa una lista explícita de los 4 códigos del contrato**, no `code in userMessages`; así no se aceptan claves ajenas como `SERVER`, `GENERIC` o propiedades heredadas (`constructor`).
- **En el movimiento, el cuerpo se lee también cuando `response.ok`**, para detectar BLOCKED (una respuesta como la de `createItem`, que solo lee el cuerpo en el error, no lo detectaría).
- **El cuerpo de 200 se valida contra la Sección 4.4**; `pendingCount` debe ser entero; BLOCKED exige ≥ 1 y MOVED exige ≥ 0. Un BLOCKED con `pendingCount` ausente, 0, negativo o decimal **no** se acepta como bloqueo: se trata como error genérico `GENERIC`. Así no se arma un mensaje con un número absurdo ("tiene undefined/0/1.5 subtareas").
- **La consulta del árbol valida los seis campos de cada nodo contra la Sección 4.2**: `id` (string), `parentId` (string o `null`), `title` (string), `column` (uno de los tres valores), `position` (entero ≥ 1) y `pendingChildrenCount` (entero ≥ 0). Una 200 cuya lista tenga un nodo que no cumpla esto se trata como error genérico. Antes se validaban solo tres campos (`id`, `column`, `pendingChildrenCount`); se completó porque un nodo sin `title` o sin `parentId`, o con `position: 0` o `pendingChildrenCount` negativo o decimal, llegaría a T4.1 como un dato real de una respuesta incompleta (p. ej. un `parentId` ausente se vería como un padre faltante). No valida relaciones del árbol completo (que un `parentId` apunte a otro nodo de la lista, ausencia de ciclos): eso es obligación del servidor (contrato 6.3).
- **Una 200 cuyo cuerpo no es JSON válido o no tiene la forma de la Sección 4 se trata como error genérico** (contrato 8.3, [Decisión del contrato]).
- **El `pendingCount` del movimiento no actualiza el árbol** (contrato 4.4).

---

## 6. Mensajes de usuario (contrato 8.3; RNF-USA-04)

Textos **propuestos**; los finales deben ser aprobados. Sin códigos ni términos técnicos. Viven en `userMessages` y en `moveCardMessage`.

| Escenario | Clave | Texto propuesto |
|---|---|---|
| Bloqueo RN-12, 1 subtarea | `moveCardMessage(1)` | "No se puede cerrar: tiene 1 subtarea pendiente. La tarjeta vuelve a su columna." |
| Bloqueo RN-12, n subtareas | `moveCardMessage(n)` | "No se puede cerrar: tiene n subtareas pendientes. La tarjeta vuelve a su columna." |
| 400 datos inválidos | `INVALID_INPUT` | "No pudimos procesar la acción porque algún dato no es válido. Revísalo e inténtalo de nuevo." |
| 401 sin sesión | `UNAUTHENTICATED` | "Tu sesión no está activa. Inicia sesión de nuevo para continuar." |
| 403 sin acceso | `ACCESS_DENIED` | "No tienes acceso a este equipo." |
| 404 tarjeta inexistente | `CARD_NOT_FOUND` | "Esta tarjeta ya no existe. Actualiza el tablero para ver los cambios." |
| Error genérico (4xx sin `code`, o 200 malformada) | `GENERIC` | "No pudimos completar la acción. Inténtalo de nuevo." |
| Fallo del servidor (5xx) | `SERVER` | "Ocurrió un problema en el servidor. Inténtalo de nuevo en unos momentos." |
| Fallo de red | `NETWORK` | "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo." |

*El bloqueo no está en `userMessages` porque no es un error: su mensaje se arma con el conteo. El mensaje de bloqueo corresponde a D2 §1.1 ("muestra Tiene n subtareas pendientes") y a AC-ARB-07.1/.3.*

*El mensaje de `ACCESS_DENIED` se limita al equipo porque el contrato (8.1) reserva ese código para "el usuario no es miembro del equipo": una tarjeta de otro equipo es `CARD_NOT_FOUND`, no `ACCESS_DENIED`.*

*`INVALID_INPUT` no puede indicar cuál es el dato inválido, como sugiere D2 §1.1, porque el cliente solo conoce `code` y no el detalle (el texto `error` es técnico y no se muestra). Es consecuencia del contrato.*

---

## 7. Estados de carga y error para React

Las funciones **no lanzan** excepción ante errores de negocio ni ante el bloqueo: devuelven un resultado con un campo `status`. Así BLOCKED (200) no se confunde con un error, y el componente mapea cada `status` a su estado.

| Tipo | Variantes |
|---|---|
| `TreeResult` | `{ status: 'ok', cards }` · `{ status: 'error', message }` |
| `MoveCardResult` | `{ status: 'moved' }` · `{ status: 'blocked', pendingCount, message }` · `{ status: 'error', message }` |
| `RequestState` | `{ isLoading: boolean, errorMessage: string \| null }`, con `initialRequestState` |

**Alcance en T5.1** T5.1 entrega los **tipos** de estado (`RequestState`) y su valor inicial (`initialRequestState`), no un hook. Ninguna función de `api.ts` usa `RequestState`: el hook de React que lo gestiona (poner `isLoading`, guardar el mensaje, reintentar) se construye al integrar en **T5.2**. Se decidió no añadir el hook aquí porque T5.1 no integra con componentes (Sección 1).

**Regla para la interfaz (D2 §1.1; contrato 10.4).** Cualquier `status` del movimiento distinto de `moved` (es decir, `blocked` y `error`) devuelve la tarjeta a su columna. La aplican T4.2 y T5.2; T5.1 solo entrega el resultado tipado que lo permite. Se documenta aquí porque esas tareas la necesitan.

*Nombres de props **[Por acordar]** con T4.2 (sugeridos `isLoading` y `errorMessage`); el acuerdo no está registrado en el repositorio actualmente. Si T4.2 fija otros nombres, se ajusta `RequestState` sin tocar la lógica de las funciones.*

---

## 8. Funciones del cliente

### 8.1 `fetchTree(teamId): Promise<TreeResult>`

GET /api/teams/{teamId}/cards [Decisión P2 en v0.6] (ruta aprobada por el revisor). Devuelve la lista de CardNode o un error. Valida que la respuesta sea una lista cuyos nodos cumplan la forma de la Sección 4.2 del contrato (seis campos, CV-2); si no, error genérico. Clasifica según la Sección 5.

### 8.2 `moveCard(teamId, cardId, request): Promise<MoveCardResult>`

`PATCH /api/teams/{teamId}/cards/{cardId}/move` **[Contrato]** (ruta cerrada, P2 del movimiento). Cerrar es `targetColumn: "DONE"`. Lee y valida el cuerpo también en 200 (Sección 4.4) y decide por `outcome`: `MOVED` con `pendingCount` entero ≥ 0 → `moved`; `BLOCKED` con `pendingCount` entero ≥ 1 → `blocked` con mensaje; en otro caso (error HTTP, o 200 malformada) → `error`.

### 8.3 Identificación con el token de desarrollo (contrato §3; ADR 0007)

- `devAuthToken()` lee `import.meta.env.VITE_DEV_AUTH_TOKEN`. `buildHeaders` añade `Authorization: Bearer <token>` cuando hay token; `fetchWithTimeout` aplica esto a **las dos** funciones, en un solo lugar.
- Si no hay token, no se envía la cabecera: el servidor decide (401 cuando el guard de autenticación esté activo). El cliente ya traduce `UNAUTHENTICATED` a su mensaje (Sección 6).
- **El token no vive en el código ni en el repositorio**: se define en la configuración local de entorno. El prefijo `VITE_` hace que Vite lo exponga en el JavaScript del navegador, así que esto vale **solo** para el token de desarrollo del ADR 0007, no para credenciales reales.
- **Estado de CV-1 — corregido en código, pendiente en entorno** El cliente ya envía la cabecera. Falta la configuración del entorno: definir VITE_DEV_AUTH_TOKEN en el .env local del frontend y propagarlo al contenedor web en `src/docker-compose.yml` (hoy no lo hace). Mientras eso no se complete, CV-1 no se ha verificado contra el backend real: lo probado es el comportamiento del cliente con respuestas simuladas, no el flujo de extremo a extremo con el guard del servidor. Esos archivos son configuración compartida del equipo y no se modifican unilateralmente (T5.1-Q6).

---

## 9. Ejemplos y verificación

### 9.1 Casos verificables del ticket

| Caso | Respuesta simulada (contrato) | Resultado del cliente | Estado |
|---|---|---|---|
| Consulta del árbol | 200, lista de `CardNode` (árbol de 6.6) | `ok` con 4 nodos | OK |
| Movimiento exitoso | 200, `outcome: MOVED` | `{ status: 'moved' }`, sin mensaje de error | OK |
| Bloqueo, 1 subtarea | 200, `BLOCKED`, `pendingCount: 1` | `blocked`, mensaje de 1 subtarea pendiente | OK |
| Bloqueo, varias | 200, `BLOCKED`, `pendingCount: 2` | `blocked`, mensaje de 2 subtareas pendientes | OK |
| Datos inválidos | 400 `INVALID_INPUT` | `error`, mensaje de datos | OK |
| Sin sesión | 401 `UNAUTHENTICATED` | `error`, mensaje de sesión | OK |
| Sin acceso | 403 `ACCESS_DENIED` | `error`, mensaje de acceso | OK |
| Tarjeta inexistente | 404 `CARD_NOT_FOUND` | `error`, mensaje de tarjeta no encontrada | OK |
| Servidor no responde | Fallo de red (`fetch` lanza) | `error`, mensaje de conexión | OK |

### 9.2 Casos de regresión

| Caso | Respuesta simulada | Resultado del cliente | Estado |
|---|---|---|---|
| 404 **sin** `code` (como el `NotFoundError` del PR #27) | 404 `{ error }` | `error`, mensaje `GENERIC` (no `SERVER`) | OK |
| Fallo del servidor | 500 `{ error }` | `error`, mensaje `SERVER` | OK |
| BLOCKED con `pendingCount` 0, ausente o decimal | 200 `BLOCKED` con `pendingCount` inválido | `error`, mensaje `GENERIC` (no muestra un número absurdo) | OK |
| 200 con cuerpo JSON `null` | 200 `null` | `error`, mensaje `GENERIC` (no revienta `moveCard`) | OK |
| `code` ajeno al contrato (`"constructor"`, `"SERVER"`) | 400 con ese `code` | `error`, mensaje `GENERIC` | OK |
| Árbol malformado | 200 `[{foo:1}, null, 7]` | `error`, mensaje `GENERIC` (no se acepta como 3 nodos) | OK |
| Servidor que no responde (T5.1-Q4) | Conexión aceptada, sin respuesta | `error`, mensaje de conexión al agotarse el tiempo límite | OK |
| Authorization con token (CV-1) | Petición con `VITE_DEV_AUTH_TOKEN` definido | `fetchTree` y `moveCard` envían `Authorization: Bearer <token>` | OK |
| Authorization sin token (CV-1) | Petición sin token | No se envía la cabecera `Authorization` | OK |
| Nodo del árbol incompleto o inválido (CV-2) | 200 con un nodo sin `title`/`parentId`, `position: 0`, `pendingChildrenCount: -1` | `error`, mensaje `GENERIC` (no se acepta) | OK |

### 9.3 Cómo se verificó

- **`npm run typecheck`** (`tsc --noEmit`) sobre `src/frontend`: **sin errores**.
- **Prueba manual** con respuestas simuladas basadas solo en el contrato (`src/frontend/src/tree_mock.ts`): los 9 casos del ticket (9.1) y los 10 de regresión (9.2) pasan. La simulación reemplaza `globalThis.fetch` con respuestas del contrato (árbol de 6.6; movimientos y errores de 7.7, 8 y 9).
- El frontend no tiene corredor de pruebas; no se añadió uno.

### 9.4 Archivo temporal de simulación

`src/frontend/src/tree_mock.ts` contiene **datos de prueba**, no de producción: respuestas simuladas basadas solo en el contrato de T3.1. Está marcado como temporal en su cabecera, **no debe integrarse en la aplicación** ni importarse desde `app.tsx` o los componentes, y se ajusta o se elimina cuando exista el backend real (T3.2) o cambie el contrato.

**Cómo se usa (solo para la prueba manual):**

`tree_mock.ts` no se ejecuta por sí solo: es un servidor simulado que se instala desde otro código (un script de prueba o la consola del navegador) y hace que `api.ts` reciba respuestas del contrato en lugar de llamar a un backend.

1. `installTreeMock()` reemplaza `globalThis.fetch` por una versión que responde según el contrato. Se llama una vez antes de usar el cliente.
2. Se invoca `fetchTree` / `moveCard` de `api.ts` con los identificadores de `mockData`, que eligen el caso a simular (éxito, bloqueo, cada error, fallo de red, servidor que no responde, cuerpos malformados).
3. `uninstallTreeMock()` restaura el `fetch` original al terminar.

```ts
import { fetchTree, moveCard } from './api';
import { installTreeMock, uninstallTreeMock, mockData } from './tree_mock';

installTreeMock();
await fetchTree(mockData.teamA);                 // 200 con el árbol de 6.6
await moveCard(mockData.teamA, mockData.cardBlockedOne,
               { targetColumn: 'DONE', position: 2 }); // BLOCKED, pendingCount 1
uninstallTreeMock();
```

Los identificadores de `mockData` (al final del archivo) indican qué caso cubre cada uno: `cardMoved`, `cardBlockedOne`, `cardBlockedMany`, `card400`, `card401`, `card403`, `card404`, `card404NoCode`, `card500`, `cardBlockedZero`, `cardBlockedUndefined`, `cardBlockedDecimal`, `card200Null`, `networkDownTeam`, `noResponseTeam`, `malformedTreeTeam`.

---

## 10. Correspondencia con el contrato (Sección 10.5)

| Exige el contrato (10.5) | Cómo lo cumple T5.1 |
|---|---|
| Tipos de `api.ts` = Sección 4 | `CardNode`, `MoveCardRequest`, `MoveCardResponse`, `ErrorResponse` (Sección 4 de este documento) |
| Interpretar según 8.3; leer el cuerpo también en 200 | Sección 5; `moveCard` lee y valida el cuerpo en 200 |
| Mensajes a partir de `code` y `pendingCount`; no mostrar `error` | Sección 6; `httpErrorMessage` y `moveCardMessage` |
| Posiciones según la convención 7.4 | El cliente no elige la posición; la recibe en `MoveCardRequest`. La convención 7.4 la aplicará quien arme la petición (T4.1/T5.2) |
| Evidencias esperan 200 para BLOCKED | La prueba manual trata BLOCKED como 200 |

---

## 11. Propuestas y preguntas abiertas que afectan a T5.1

### 11.1 Dependencias del contrato de T3.1

Con el contrato v0.6, P2, P4, P5, P8 y P13 pasaron de propuesta a decisión; el cliente ya no depende de que se aprueben, solo de que no cambien. Quedan como puntos de un solo lugar si el contrato se ajustara:

| ID | Tema | Efecto en el cliente si cambia |
|---|---|---|
| P2 | Ruta de la consulta del árbol (decidida en v0.6) | Cambiaría `apiRoutes.tree` (un solo lugar) |
| P4 | `pendingChildrenCount` (decidido en v0.6) | Afecta a `CardNode`; el cliente solo lo recibe |
| P5 | Formato `{ code, error }` (decidido en v0.6) | Si cambiara, la lectura de `code` (un solo lugar) |
| P8 / OQ-1 | 401 e identificación temporal con token (decidido en v0.6; ADR 0007) | Afecta a `UNAUTHENTICATED` y a la cabecera `Authorization`. El login definitivo (OQ-1) reemplazará el mecanismo sin cambiar la cabecera |
| P13 | 400 y 403 (decididos en v0.6; ADR 0007) | Afecta a los códigos HTTP de `INVALID_INPUT` y `ACCESS_DENIED` |

### 11.2 Preguntas abiertas de esta tarea

| ID | Pregunta | Estado |
|---|---|---|
| T5.1-Q1 | Nombres finales de las props de estado de carga y error | **[Por acordar]** con T4.2; hoy `isLoading` y `errorMessage` |
| T5.1-Q2 | Textos finales de los mensajes de usuario | Se aprueban en el PR (revisor Hare) |
| T5.1-Q6 | De dónde obtiene el navegador el token de desarrollo y cómo llega al contenedor | CV-1 está corregido en código (el cliente envía Authorization). Pendiente de entorno y sin verificar en real: falta definir VITE_DEV_AUTH_TOKEN en el .env del frontend y propagarlo al servicio web de `src/docker-compose.yml`. Son archivos de configuración compartida: no se modifican unilateralmente (acordado con el revisor). La verificación de extremo a extremo queda pendiente de completar esa configuración.

### 11.3 Propuestas

| ID | Propuestas | Estado |
|---|---|---|
| T5.1-Q4 | Tiempo límite en `fetch` (si el servidor no responde, `isLoading` nunca terminaría cuando exista el hook en T5.2) | **Implementado.** `fetchWithTimeout` aborta la petición con `AbortController` tras `requestTimeoutMs` (10 s); el caso se trata como fallo de red (mensaje de conexión). Lo usan `fetchTree` y `moveCard` |
| T5.1-Q5 | Un ayudante puro en `api.ts` para la convención de posición al cerrar (contrato 7.4), que T5.2 reutilizaría | **No implementado .** El cliente no elige la posición, la recibe. Queda para T5.2 |

---

## 12. Registro de aprobaciones y cambios

### 12.1 Aprobación

| Integrante | Papel en T5.1 | Estado | Fecha |
|---|---|---|---|
| Deisy Viviana Lara Sisa | Autora y responsable | — | 12/12/26 |
| Hare Zeiyiukuin Atehortua Rincon | Revisor. Su aprobación en el PR cierra T5.1 | Pendiente | — |

### 12.2 Historial de versiones

| Versión | Cambios |
|---|---|
| v0.6 | Se adopta el contrato T3.1 v0.6 como fuente: P2, P4, P5, P8, P13 y P14 pasan de propuesta a decisión; se actualizan las marcas en las Secciones 4 y 11 |
| v0.7 | Correcciones del PR #37 contra el contrato v0.6. **CV-1:** se envía `Authorization: Bearer <token>` en `fetchTree` y `moveCard` (`devAuthToken` + `buildHeaders` en `fetchWithTimeout`), con el token de `import.meta.env.VITE_DEV_AUTH_TOKEN`; si no hay token, no se envía la cabecera. Se añade la Sección 8.3 y se registra el pendiente de configuración (T5.1-Q6: `.env` del frontend y `docker-compose`). **CV-2:** `isCardNode` valida los seis campos de la Sección 4.2 (antes solo tres). Se añaden los casos CV-1 y CV-2 al mock (`invalid-nodes-tree`, captura de `Authorization`) y a la Sección 9.2. Se restaura esta subsección 12.2, que se había perdido en una edición anterior |

