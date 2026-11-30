# Slackless — Contratos JSON de RF-ARB-07 (T3.1)

## 0. Metadatos

|                         |                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------|
| **Ticket**              | T3.1 — Definir y publicar contratos JSON para endpoints de RF-ARB-07. *Identificador de Jira: pendiente de confirmar* |
| **Autor**               | Hare Zeiyiukuin Atehortua Rincon. *El texto del ticket dice "Responsable: Hare (en conjunto con Deisy)"; el acuerdo del equipo es que el autor es Hare. Pendiente de corregir en el ticket* |
| **Consulta y revisión** | Deisy Viviana Lara Sisa                                                            |
| **Aprobación**          | *Pendiente (P10).* El ticket pide la aprobación de Deisy, David y Fredy; la tabla de revisores menciona solo a Deisy |
| **Estado**              | Candidata, pendiente de aprobación (P10). Estado de cada sección en la tabla siguiente |
| **Fecha**               | *Se fija al publicar*                                                              |
| **Ubicación propuesta** | `docs/design/03_Contratos_JSON_RF-ARB-07.md` *(P11)*                              |
| **Código de referencia**| Rama main (código integrado del walking skeleton: filtro global de excepciones, controladores base, proxy de Vite y api.ts). Este contrato no toma como fuente ningún código sin fusionar. Las rutas de archivo usan la raíz src/ actual; el renombrado a app/ está pendiente de confirmación. |
| **Relación con la implementación** | Según los tickets, T3.1 bloquea a T2.1, T3.2, T4.1 y T5.1. Este contrato se deriva de D1, D2 y RF-ARB-07, y la implementación de esos tickets se alinea con él. Si el código difiere del contrato, se corrige el código o se propone un cambio al contrato; el código no redefine el contrato |

**Estado por sección**

| Sección | Estado | Ya definido para implementar | Depende de decisiones pendientes |
|---|---|---|---|
| 0. Metadatos | Candidata | — | Aprobadores (P10), ubicación (P11), identificador de Jira |
| 1. Alcance | Candidata | Las dos operaciones del contrato | Exclusión del aviso en tiempo real (P9); respuesta sin sesión (P8) |
| 2. Fuentes y trazabilidad | Candidata | — | — |
| 3. Convenciones generales | Candidata | Prefijo `/api`, JSON, `camelCase`, identidad desde la sesión, valores de columna | Ubicación de `teamId` y `cardId` en la ruta (P2) |
| 4. Tipos | Candidata | `Column`, `MoveCardRequest` (con la regla de `position`), `MoveCardResponse` | `CardNode.pendingChildrenCount` (P4), formato `ErrorResponse` (P5), códigos 400 y 403 (P13), 401 (P8) |
| 5. Estados | Candidata | Columnas, subtareas pendientes, cuándo se aplica RN-12 | Categorías ABIERTO, BLOQUEADO y CERRADO (interpretación de los tickets; dependen de P4); padre en `DONE` con pendientes (OQ-3) |
| 6. Consulta del árbol | Candidata | Campos de `CardNode` y garantías de la respuesta | Ruta (P2), lista plana (P3), `pendingChildrenCount` (P4), orden (P14), formato de error (P5), 400 y 403 (P13), 401 (P8) |
| 7. Movimiento | Candidata | Petición y respuesta, `BLOCKED` con HTTP 200, RN-12, orden de evaluación, `CARD_NOT_FOUND` con HTTP 404, regla de `position`, convención de cierre y correspondencia con `MoveResult` | Ruta y método (P2), formato de error (P5), 400 y 403 (P13), 401 (P8), aviso en tiempo real (P9); OQ-2, OQ-3 y OQ-4 |
| 8. Catálogo de errores | Candidata | Códigos de error, orden en que se evalúan, respuestas sin `code` y reglas de interpretación del cliente | Formato `{ code, error }` (P5), 400 y 403 (P13), 401 (P8) |
| 9. Ejemplos completos | Candidata | Casos de AC-ARB-07.1 a AC-ARB-07.4, movimiento fuera de `DONE`, árbol con subtareas de segundo nivel y errores 400, 401, 403 y 404 | Rutas (P2), `pendingChildrenCount` (P4), formato de error (P5), 401 (P8), 400 y 403 (P13), orden (P14) |
| 10. Correspondencia con el diseño | Candidata | Implicaciones del contrato para cada frente | Lectura del árbol en el servidor (P4); atomicidad (OQ-4) |
| 11. Decisiones pendientes | Candidata | Lista consolidada de lo pendiente y de lo cerrado | — |
| 12. Registro de aprobaciones y cambios | Candidata | Historial de versiones | Aprobadores (P10) |

*Candidata: revisada por el autor y lista para la aprobación del documento. Ninguna sección está aprobada todavía: todas quedan sujetas a la aprobación del documento (P10), y lo que depende de una propuesta cambia si esta no se aprueba.*

**Decisiones cerradas en esta versión**

| ID | Decisión | Sección |
|---|---|---|
| P1 | `BLOCKED` se responde con HTTP 200 y `{ "outcome": "BLOCKED", "pendingCount": n }`. Se descarta 409/422 | 7.6 |
| P6 y OQ-5 (en el alcance de este contrato) | Regla de `position`: entero de 1 a 2 147 483 647; el servidor guarda el valor recibido y no reacomoda otras tarjetas | 7.3 |
| — | El conteo del árbol se llama `pendingChildrenCount`; `pendingCount` queda solo en `MoveCardResponse` | 4.2 |
| — | Convención temporal para elegir `position` al cerrar una tarjeta | 7.4 |

**Marcas usadas en este documento**

| Marca | Significado |
|---|---|
| *(sin marca)* | Respaldado por una fuente de diseño, requisito o ADR, citada en la Sección 2 |
| **[Ticket]** | Respaldado por el ticket T3.1. Es un texto de planificación que no está versionado en el repositorio |
| **[Código]** | Comportamiento comprobado leyendo el código integrado en `main` |
| **[Esperado]** | Comportamiento esperado de NestJS, Express, Vite o TypeScript que no se ha ejecutado en este proyecto |
| **[Decisión del contrato]** | Definido por este documento a partir de las fuentes, donde estas no lo fijan. Es vinculante para la implementación y queda sujeto a la aprobación del documento (P10) |
| **[Propuesta Pn]** | Pendiente de aprobación (Sección 11) |
| **[Interpretación]** | Lectura propuesta de un ticket; ninguna fuente de diseño la define |
| **[Pendiente OQ-n]** | Depende de una pregunta abierta de D2 §5 |
| **[Por confirmar]** | Supuesto que debe confirmar el responsable del dato |

---

## 1. Alcance

**Incluye:**

- Consulta del árbol de tarjetas de un equipo (Sección 6) **[Ticket]**.
- Movimiento de una tarjeta a otra columna (Sección 7). Cerrar una tarjeta es moverla a `DONE`; no existe una operación de cierre separada (RF-ARB-07 §4.3, D1 §3.4, D2 §3.1).
- Códigos HTTP, formato de errores y ejemplos de las dos operaciones **[Ticket]**.

**No incluye:**

| Tema | Motivo |
|---|---|
| Evento en tiempo real "tarjeta movida" | Es un aviso que envía el servidor, no una petición ni una respuesta **[Propuesta P9]**. Si se aprueba la exclusión, quedan sin cubrir en este contrato el paso 5 del flujo principal de RF-ARB-07 §4.3 ("muestra el cambio a los demás miembros") y la postcondición de D2 §3.1 sobre el evento |
| Mecanismo de sesión y autenticación | Es una capacidad del Módulo Users (D2 A-2) y está pendiente de OQ-1. Este documento solo propone cómo responde la API cuando no hay sesión **[Propuesta P8]** |
| Crear, editar o eliminar tarjetas, y cambiar su padre | No forman parte de RF-ARB-07 ni del ticket T3.1 |
| Política para un padre en `DONE` con subtareas pendientes | Es OQ-3 de D2. Este documento describe cuándo ocurre (Sección 5.5) pero no lo resuelve |
| Indicador de progreso (RF-ARB-05), colores (RF-ARB-13), responsable y fecha límite | No los pide RF-ARB-07 ni el ticket T3.1 |

---

## 2. Fuentes y trazabilidad

### 2.1 Fuentes

| Fuente | Tipo |
|---|---|
| `docs/design/01_Architectural_and_Detailed_Design.md` (D1) | Diseño |
| `docs/design/02_Interaction_and_Data_Design.md` (D2) | Diseño |
| `docs/diagramas/02-modelo-entidad-relacion.mmd` (modelo entidad-relación) | Diseño |
| `docs/requerimientos/RF-ARB-07.md` | Requisito |
| `docs/adr/0003_Validacion_Cierre_En_Servidor.md` (Aprobado) | Decisión de arquitectura |
| Ticket T3.1 y tickets relacionados (T1.1, T2.1, T3.2, T4.1, T5.1) | Planificación, no versionada en el repositorio |
| `src/backend/src/common/app_exception_filter.ts`, `src/backend/src/common/validation_error.ts` | Código integrado |
| `src/backend/src/modules/items/item_controller.ts`, `src/backend/src/modules/health/health_controller.ts` | Código integrado |
| `src/frontend/vite.config.ts`, `src/frontend/src/api.ts` | Código integrado |

**No son fuente de este contrato:** `docs/diagramas/04-secuencia-cierre-padre.mmd` y las menciones de HTTP 400/422 o de `ValidationError` para RN-12 en los tickets T2.1 y T3.1. Están desactualizadas respecto a D1 y D2 (Sección 7.6).

### 2.2 Trazabilidad de las reglas

| Regla del contrato | Fuente | Tipo |
|---|---|---|
| Parámetros de la operación de movimiento | D2 §3.1 (Input); D1 §3.2 | Diseño |
| `userId` se toma de la sesión y se descarta si viene del cliente | D2 A-2; D2 §3.1 (Input) | Diseño |
| La sesión ya está verificada cuando una operación llega al servidor | D2 A-2 | Diseño |
| `teamId` se envía en cada solicitud y toda consulta filtra por equipo | D2 §1, decisión de interacción; D2 §3.4 | Diseño |
| `teamId` va **en la ruta** | — | **[Propuesta P2]** |
| Valores de columna y su correspondencia con la base | D2 §3, convenciones; D1 §3.2 (`Column`); modelo entidad-relación (`Tarjeta.columna`) | Diseño |
| Identificadores como cadenas, `uuid` en la base | D2 A-6 | Diseño |
| Respuesta con `outcome` y `pendingCount`; `pendingCount` es 0 si `MOVED` y 1 o más si `BLOCKED` | D2 §3.1 (Output); D2 §3.2 (Output) | Diseño |
| `pendingCount` cuenta las subtareas directas fuera de *Hecho* cuando el resultado es `BLOCKED` | D2 §3.1 (postcondiciones); D2 §3.2 (postcondiciones) | Diseño |
| `BLOCKED` es un resultado del movimiento, no un fallo | D1 §3.2, nota bajo el diagrama; D1 §3.3 (`MoveResult`); D2 §3, convenciones; D2 §3.1 (Output) | Diseño |
| `BLOCKED` se responde con HTTP 200 | Traducción a HTTP del resultado anterior | **[Decisión del contrato]** |
| Si el destino no es `DONE`, no se leen las subtareas | D2 §3.2 (invariantes) | Diseño |
| `BoardController` arma la respuesta a partir de `MoveResult` | D1 §3.2, nota bajo el diagrama; D1 §3.3, fila `BoardController`; D2 §3.1 (Output) | Diseño |
| Fallos `INVALID_INPUT`, `ACCESS_DENIED`, `CARD_NOT_FOUND`; no son un `MoveResult` | D2 §3, convenciones; D2 §3.1 (fallos); D1 §3.2 | Diseño |
| `CARD_NOT_FOUND` lo traduce a HTTP la capa HTTP, no el servicio | D1 §3.3 (`BoardController` arma la respuesta de `CARD_NOT_FOUND`); D1 §4 (`CardMoveService` no conoce HTTP) | Diseño |
| Orden de evaluación: entrada, membresía, tarjeta | D1 §3.4; D2 §3.1 (ejemplos) | Diseño |
| Tarjeta de otro equipo = `CARD_NOT_FOUND` | D2 §3.1; D2 §3.4 | Diseño |
| Equipo inexistente = `ACCESS_DENIED` | D2 §3.3 | Diseño |
| Un movimiento solo cambia la columna y la posición de la tarjeta movida | D2 §3.1, invariante I-2; D2 §3.7 | Diseño |
| Rango de `position` y ausencia de reacomodo | D2 §3.1 (I-2); D2 §3.7; modelo entidad-relación (`int posicion`) | **[Decisión del contrato]** |
| Definición de subtarea pendiente: directa y en *Por hacer* o *En progreso* | RF-ARB-07 §2 | Requisito |
| RN-12 solo se aplica al mover a `DONE` | D2 §3.2; D2 §3.1 (ejemplo "Destino distinto de *Hecho*") | Diseño |
| Si RN-12 rechaza, no se modifica ningún dato | ADR 0003; AC-ARB-07.4; D2 §3.1 (postcondiciones) | ADR, requisito y diseño |
| El conteo de pendientes se calcula y no se guarda | D2 §2.1; D2 §2.4 | Diseño |
| El texto que ve el usuario lo arma la interfaz | D1 §3.3 (`MoveResult`); RNF-USA-04; ticket T5.1 | Diseño y ticket |
| Campos de la tarjeta disponibles | Modelo entidad-relación (`Tarjeta`); D2 §2.2 | Diseño |
| `CARD_NOT_FOUND` responde HTTP 404 | Ticket T3.1, criterio de aceptación | **[Ticket]** |
| Documento en `docs/` con ejemplos de 200, 400/422 y 404 | Ticket T3.1, criterio de aceptación. El 400/422 para RN-12 no se sigue (Sección 7.6) | **[Ticket]** |
| Prefijo `/api` | `vite.config.ts` (el proxy solo reenvía `/api`); `item_controller.ts` (`@Controller('api/items')`) | **[Código]** |
| Cuerpos de error que produce hoy el servidor | `app_exception_filter.ts` | **[Código]** |

---

## 3. Convenciones generales

| Aspecto | Regla | Respaldo |
|---|---|---|
| Prefijo de rutas | Las rutas de este contrato empiezan por `/api`. No es una regla de diseño: es la convención del código actual y una restricción técnica, porque el proxy de Vite solo reenvía al backend las rutas `/api`. El skeleton no la aplica a todas sus rutas: `health/db` no la lleva | **[Código]** |
| Formato | Peticiones y respuestas en JSON (`Content-Type: application/json`) | **[Código]** (`api.ts`) |
| Nombres de propiedades | `camelCase` | **[Código]** (`item_model.ts`: `createdAt`) |
| Identificadores | Cadenas. Se entiende por "mal formado" un valor que no es un UUID: es la lectura de D2 A-6, que los define como `uuid` en la base. Un identificador ausente o mal formado produce `INVALID_INPUT` (D2 §3.1, fallos) | Diseño, con la interpretación indicada |
| Fechas | ISO 8601, si alguna respuesta las incluye. Ninguna respuesta de este contrato las incluye | **[Código]** (`item_model.ts`) |
| Identidad del solicitante | La obtiene el servidor a partir de la sesión. Ninguna petición incluye `userId`; si un cliente lo envía, el servidor lo ignora | D2 A-2; D2 §3.1 |
| Equipo | Cada operación recibe `teamId`, y toda lectura y escritura filtra por él | D2 §1 |
| Ubicación de `teamId` y `cardId` | En la ruta | **[Propuesta P2]** |
| Columnas | Solo los valores de la Sección 5. La traducción a los valores de la base (`por_hacer`, `en_progreso`, `hecho`) es interna del servidor y no aparece en el contrato | D2 §3, convenciones |

---

## 4. Tipos

Los tipos describen el JSON que viaja entre el cliente y el servidor. No son clases del código: el modelo interno (`Card`, `MoveResult`) es el de D1 §3.2. Su correspondencia con este JSON se documenta en la Sección 7.8.

### 4.1 `Column`

Cadena con uno de estos tres valores: `"TO_DO"`, `"IN_PROGRESS"`, `"DONE"` (D1 §3.2; D2 §3). Son los únicos valores válidos de columna en este contrato. Cualquier implementación que exponga o reciba columnas, en el backend o en el frontend, usa exactamente estos valores.

### 4.2 `CardNode` — una tarjeta en la respuesta del árbol

| Propiedad | Tipo | Obligatoria | Significado | Origen |
|---|---|---|---|---|
| `id` | string | Sí | Identificador de la tarjeta | `Tarjeta.id` |
| `parentId` | string o `null` | Sí | Tarjeta padre; `null` si es raíz | `Tarjeta.padre_id`, "nulo si es tarea raiz" |
| `title` | string | Sí **[Por confirmar]** | Título de la tarjeta | `Tarjeta.titulo` |
| `column` | `Column` | Sí | Columna actual | `Tarjeta.columna` |
| `position` | integer | Sí | Posición dentro de su columna. El cliente la necesita para armar una petición de movimiento válida (Secciones 4.3 y 7.4) | `Tarjeta.posicion`; D2 §3.1 |
| `pendingChildrenCount` | integer ≥ 0 | Sí | Número de subtareas **directas** de esta tarjeta que no están en `DONE` en el momento de la lectura. **No incluye** subtareas de niveles inferiores. Se calcula en el servidor y se informa con su valor real **también cuando la tarjeta está en `DONE`** (Sección 5.5) **[Propuesta P4]** | Calculado (D2 §2.1) |

*`teamId` no se incluye en cada nodo porque identifica al equipo de toda la consulta.*

*`title` obligatorio **[Por confirmar]**: el modelo entidad-relación no declara si `titulo` puede ser nulo. D2 §2.2 marca explícitamente los campos opcionales de `Tarjeta` (`padre_id`, `color`, responsable) y no marca `titulo`, y OQ-7 menciona un límite de longitud para el título. Debe confirmarlo quien defina la tabla (T1.1).*

*`pendingChildrenCount` es **informativo**: describe el estado en el momento de la lectura. La decisión de RN-12 la toma el servidor cuando recibe el movimiento (ADR 0003), y el valor puede haber cambiado entre la lectura y el intento de cierre.*

*Nombre del campo **[Decisión del contrato]**: se llama `pendingChildrenCount`, y no `pendingCount`, porque mide algo distinto de `MoveCardResponse.pendingCount` (Sección 4.4). Así cada tipo del cliente (`frontend/src/api.ts`) tiene un campo con un único significado. Se usa "pending" y no "open" porque "subtarea pendiente" es el término de RF-ARB-07 §2 y porque ABIERTO es una de las categorías de la Sección 5.4, con otro significado.*

*La forma de la respuesta del árbol (lista de nodos, orden y garantías sobre `parentId`) se define en la Sección 6 **[Propuesta P3]**.*

### 4.3 `MoveCardRequest` — cuerpo de la petición de movimiento

| Propiedad | Tipo | Obligatoria | Regla |
|---|---|---|---|
| `targetColumn` | `Column` | Sí | Uno de los valores de la Sección 4.1. Cerrar una tarjeta es enviar `"DONE"` |
| `position` | integer | Sí | Obligatoria porque la operación la exige (D2 §3.1, Input; D1 §3.2). Entero de 1 a 2 147 483 647 **[Decisión del contrato]**. Regla completa en la Sección 7.3 |

*La petición no incluye `userId` (sale de la sesión, D2 A-2) ni `teamId` (va en la ruta **[Propuesta P2]**). Este contrato no define otras propiedades.*

*Qué guarda el servidor con `position` y por qué no reacomoda otras tarjetas: Sección 7.3. Cómo elige el cliente la posición al cerrar una tarjeta: Sección 7.4.*

### 4.4 `MoveCardResponse` — resultado de un movimiento procesado

| Propiedad | Tipo | Valores | Regla |
|---|---|---|---|
| `outcome` | string | `"MOVED"` o `"BLOCKED"` | `MOVED`: la tarjeta quedó en `targetColumn` y `position`. `BLOCKED`: RN-12 impidió moverla a `DONE` y no se modificó ningún dato |
| `pendingCount` | integer | `0` si `MOVED`; `1` o más si `BLOCKED` (D2 §3.1, Output; D2 §3.2, Output) | Solo con `BLOCKED` es un conteo: el número de subtareas directas fuera de `DONE` cuando se evaluó RN-12 (D2 §3.1, postcondiciones). Con `MOVED` es un valor fijo que **no describe las subtareas de la tarjeta** |

**Qué significa `pendingCount` en cada caso:**

| Caso | `outcome` | `pendingCount` | Qué se sabe | Respaldo |
|---|---|---|---|---|
| Destino `DONE`, sin subtareas pendientes | `MOVED` | 0 | En el momento de evaluar, la tarjeta no tenía subtareas directas fuera de `DONE` | D2 §3.1, postcondiciones de `MOVED` |
| Destino `DONE`, con subtareas pendientes | `BLOCKED` | n ≥ 1 | n subtareas directas fuera de `DONE` en el momento de evaluar | D2 §3.1, postcondiciones de `BLOCKED` |
| Destino `TO_DO` o `IN_PROGRESS` | `MOVED` | 0 | **Nada sobre las subtareas.** El servidor no las lee (D2 §3.2) y la tarjeta puede seguir teniendo subtareas pendientes | D2 §3.2, invariantes |

*En consecuencia, el cliente **no debe usar** el `pendingCount` de esta respuesta para actualizar el `pendingChildrenCount` del árbol (Sección 4.2). D2 no define ningún otro significado para el valor 0 cuando el destino no es `DONE`, y este contrato no le añade uno.*

*`BLOCKED` se responde con **HTTP 200** y este cuerpo **[Decisión del contrato]**. D1 y D2 tratan `BLOCKED` como un resultado del movimiento y no como un fallo; el contrato no usa 409 ni 422 para RN-12 (Sección 7.6).*

*Correspondencia con el diseño: este JSON **no** es la clase `MoveResult` serializada. Según D1 §3.2 (nota bajo el diagrama) y D1 §3.3 (fila `BoardController`), `BoardController` recibe el `MoveResult` y con él arma esta respuesta: `outcome` es `MOVED` si `isMoved()` y `BLOCKED` si no; `pendingCount` es `getPendingCount()`. `MoveResult.success()` tiene `getPendingCount() = 0` (D2 §3.2). Si el controlador devolviera la instancia de `MoveResult` sin convertirla, NestJS podría serializar sus atributos internos (`moved` y `pendingCount`, según D1 §3.2) en lugar de este cuerpo **[Esperado]**. El detalle está en la Sección 7.8.*

### 4.5 `ErrorResponse` — cuerpo de los errores de negocio

| Propiedad | Tipo | Significado |
|---|---|---|
| `code` | `ErrorCode` | Identifica el fallo para que el cliente decida cómo actuar |
| `error` | string | Descripción técnica, para registro y depuración |

*Formato **[Propuesta P5]**.*

> **Diferencia con el walking skeleton.** En `src/frontend/src/api.ts`, la propiedad `error` se muestra directamente al usuario (comentario: "La API manda `{ error }` en los 400; se muestra tal cual al usuario") **[Código]**. En este contrato, `error` es una descripción **técnica** y **no** debe mostrarse al usuario. El texto visible lo redacta la interfaz a partir de `code` (RNF-USA-04; ticket T5.1). Se conserva el nombre `error` porque coincide con los cuerpos que ya produce el filtro global.

**Qué produce hoy el servidor.** El filtro global, `app_exception_filter.ts` **[Código]**, **no garantiza** el formato `{ code, error }`:

| Lo que llega al filtro | Respuesta actual |
|---|---|
| `ValidationError` | 400 con `{ "error": "<mensaje>" }`, **sin `code`** |
| `HttpException` | Su propio código HTTP y su cuerpo **sin cambios**. Si el cuerpo es una cadena, lo envuelve como `{ "error": "<cadena>" }` |
| Cualquier otro error | 500 con `{ "error": "Error interno del servidor" }`. El detalle solo va al registro del servidor |

*Por tanto, un cuerpo `{ code, error }` llega intacto al cliente solo si se produce como una `HttpException` con ese cuerpo. Un error que no sea `HttpException` ni `ValidationError` llega como 500. Qué mecanismo corresponde a cada fallo y en qué capa se traduce está en la Sección 7.6; este documento no asigna quién lo implementa.*

**Respuestas de error que no traen `code`.** Además de lo anterior, el cliente puede recibir errores que no siguen el formato `ErrorResponse`:

| Caso | Respuesta | Tipo |
|---|---|---|
| Error interno | 500 con `{ "error": "Error interno del servidor" }` | **[Código]** |
| Ruta inexistente | 404 con el cuerpo por defecto de NestJS, que el filtro deja pasar: `{ "message": "Cannot <MÉTODO> <ruta>", "error": "Not Found", "statusCode": 404 }` | **[Esperado]** |
| La API no responde y el proxy de Vite devuelve el error | Respuesta sin cuerpo JSON. `api.ts` ya lo contempla ("el proxy devuelve un error sin ese formato") | La existencia del caso: **[Código]**. El código HTTP exacto: **[Esperado]** |
| JSON mal formado en el cuerpo de la petición | 400 producido antes de llegar al controlador; no se ha verificado su cuerpo | **[Esperado]** |

*Cómo debe interpretar el cliente cada caso, con o sin `code`, se define en la Sección 8.*

### 4.6 `ErrorCode`

| Valor | HTTP | Respaldo |
|---|---|---|
| `INVALID_INPUT` | 400 | El fallo: D2 §3.1. El código HTTP: convención del código actual (`ValidationError` → 400) **[Código]**; ninguna fuente de diseño lo fija **[Propuesta P13]** |
| `UNAUTHENTICATED` | 401 | **[Propuesta P8]**. Ver la nota siguiente |
| `ACCESS_DENIED` | 403 | El fallo: D2 §3.1. El código HTTP no lo fija ninguna fuente **[Propuesta P13]** |
| `CARD_NOT_FOUND` | 404 | El fallo: D2 §3.1. El código HTTP: ticket T3.1 **[Ticket]** |

*Sobre `UNAUTHENTICATED`: no es un fallo de las operaciones de D2. D2 A-2 supone que, cuando una operación llega al servidor, la sesión ya fue verificada y se conoce el `userId`, y deja esa verificación como capacidad del Módulo Users. La ausencia de sesión ocurre **antes** de la operación y **no equivale** al ejemplo "`userId` ausente → `INVALID_INPUT`" de D2 §3.1, que describe un parámetro interno de `requestMoveCard`, no una petición del cliente. Este contrato propone responderla con 401 y `UNAUTHENTICATED`, pero su comportamiento real depende de cómo se defina el mecanismo de sesión **[Pendiente OQ-1]**.*

*El detalle de cada fallo (cuándo ocurre, orden de evaluación y estado en que deja los datos) se documenta en la Sección 8.*

---

## 5. Estados y representación de las tarjetas

### 5.1 Columnas

| Valor | Significado | Valor en la base (interno) |
|---|---|---|
| `TO_DO` | Por hacer | `por_hacer` |
| `IN_PROGRESS` | En progreso | `en_progreso` |
| `DONE` | Hecho; la única columna que significa "terminado" (RF-KAN-01) | `hecho` |

No existe ninguna otra columna ni estado guardado (D1 §3.2; D2 §2.2). `BLOCKED` no es una columna: es uno de los dos resultados posibles de un movimiento (Sección 4.4). El conteo de subtareas pendientes no se guarda (D2 §2.1) y RN-12 se aplica en la lógica del módulo, no como una restricción de columna (D2 §2.4).

### 5.2 Subtareas pendientes

Una subtarea pendiente es una subtarea **directa** cuya columna es `TO_DO` o `IN_PROGRESS` (RF-ARB-07 §2). Las subtareas de niveles inferiores no cuentan (D2 §3.5: "sin nietas").

### 5.3 Cuándo se aplica RN-12

RN-12 solo se evalúa cuando `targetColumn` es `DONE` (D2 §3.2). En consecuencia:

- Una tarjeta con subtareas pendientes **puede moverse** a `TO_DO` o a `IN_PROGRESS`. El resultado es `MOVED`, el servidor no lee sus subtareas y la respuesta trae `pendingCount = 0`, aunque las subtareas pendientes siguen existiendo (D2 §3.2; D2 §3.1, ejemplo "Destino distinto de *Hecho*"; Sección 4.4).
- Qué ocurre al mover una tarjeta a la columna en la que ya está **[Pendiente OQ-2]**.
- Cuando el destino es `DONE`, el servidor cuenta las subtareas pendientes en ese momento. Si hay al menos una, responde `BLOCKED` y no modifica nada (ADR 0003; AC-ARB-07.4).
- Que la última subtarea pase a `DONE` no mueve al padre (RN-13; D2 §3.1).

### 5.4 Categorías ABIERTO, BLOQUEADO y CERRADO **[Interpretación]**

Los tickets T1.1 y T4.1 hablan de los estados "abierto", "bloqueado (por hijos)" y "cerrado". Ninguna fuente de diseño los define. Este contrato propone interpretarlos así:

| Categoría | Condición |
|---|---|
| CERRADO | `column = "DONE"` |
| BLOQUEADO | `column ≠ "DONE"` y `pendingChildrenCount > 0` |
| ABIERTO | `column ≠ "DONE"` y `pendingChildrenCount = 0` |

- **Son excluyentes:** cada tarjeta pertenece a exactamente una categoría.
- **No son estados guardados ni valores de `column`.** Se calculan a partir de `column` y del `pendingChildrenCount` del árbol (Sección 4.2).
- **BLOQUEADO significa "no se puede cerrar ahora", no "no se puede mover":** la tarjeta puede ir a `TO_DO` o `IN_PROGRESS` (Sección 5.3).
- **Son informativas:** quien decide si un cierre se permite es el servidor al recibir el movimiento (ADR 0003).
- **Contradicción con el ticket T1.1:** pide una "columna de estado (abierto, bloqueado, cerrado)" en la base. Eso contradice D2 §2.1 y §2.4. Este contrato no guarda "bloqueado".

**Límites de esta clasificación:**

- **Solo se puede calcular si el árbol trae `pendingChildrenCount` [Propuesta P4].** Sin ese campo, el contrato solo permite distinguir CERRADO de no cerrado.
- **Solo es válida para la última lectura del árbol.** Un movimiento puede cambiar el `pendingChildrenCount` de otra tarjeta (el padre de la tarjeta movida, si esta entra o sale de `DONE`), y la respuesta de movimiento no informa ese cambio (Sección 4.4). Lo que sí se mantiene: un movimiento no cambia las subtareas de la tarjeta movida, porque solo modifica su columna y su posición (D2 §3.1, invariante I-2).
- Cómo y cuándo obtiene el cliente un árbol actualizado no lo define esta sección.

**Ejemplo.** La tarjeta P tiene dos subtareas directas, S1 y S2. La columna "`pendingChildrenCount` de P" es el valor que devolvería una lectura del árbol después de cada paso.

| Paso | Situación o acción | `pendingChildrenCount` de P (árbol) | Categoría de P | Respuesta del movimiento |
|---|---|---|---|---|
| 1 | P en `IN_PROGRESS`; S1 en `DONE`; S2 en `TO_DO` | 1 | BLOQUEADO | — |
| 2 | Mover P a `DONE` | 1 | BLOQUEADO | `BLOCKED`, `pendingCount: 1`; nada cambia (AC-ARB-07.1) |
| 3 | Mover P a `TO_DO` | 1 | BLOQUEADO | `MOVED`, `pendingCount: 0`; RN-12 no se aplica y el 0 no describe las subtareas de P |
| 4 | Mover S2 a `DONE` | 0 | ABIERTO | `MOVED`, `pendingCount: 0` (respuesta sobre S2). P sigue en `TO_DO` (RN-13); su nuevo valor solo se conoce con otra lectura del árbol |
| 5 | Mover P a `DONE` | 0 | CERRADO | `MOVED`, `pendingCount: 0` (AC-ARB-07.2) |
| 6 | Mover S1 a `IN_PROGRESS` | 1 | CERRADO | `MOVED`, `pendingCount: 0` (respuesta sobre S1); ver Sección 5.5 |

*Subtareas de niveles inferiores: si P tiene a S1 en `DONE` y S1 tiene una hija en `TO_DO`, el `pendingChildrenCount` de P es 0 y P está ABIERTO, porque solo cuentan las subtareas directas.*

### 5.5 Padre en `DONE` con una subtarea pendiente **[Pendiente OQ-3]**

El paso 6 del ejemplo muestra que el endpoint de movimiento de este contrato permite llegar a esta situación. Mover una subtarea fuera de `DONE` es válido, porque RN-12 no se aplica cuando el destino no es `DONE` (D2 §3.2), y el padre sigue en `DONE`. D2 OQ-3 y las Open Questions 1 y 2 de RF-ARB-07 registran el caso ("ve reabrir una") sin una decisión.

Este contrato **solo** establece cómo se representa:

- La tarjeta padre sigue en la categoría CERRADO, porque la decide `column`.
- En la siguiente lectura del árbol, su `pendingChildrenCount` se informa con el valor real, por ejemplo `1` **[Propuesta P4]**.

Este contrato **no** define ninguna política para resolver la inconsistencia: ni impedir la reapertura, ni mover al padre, ni marcarlo de otra forma. Esa decisión corresponde a OQ-3.

---

## 6. Consulta del árbol de tarjetas

### 6.1 Operación

| Elemento | Especificación | Respaldo |
|---|---|---|
| Método y ruta | `GET /api/teams/{teamId}/cards` | **[Propuesta P2]** |
| Parámetro de ruta | `teamId` (string, UUID): equipo cuyo árbol se consulta | D2 §1, decisión de interacción. Su ubicación en la ruta: **[Propuesta P2]** |
| Cuerpo de la petición | Ninguno | — |
| Parámetros de consulta | Ninguno. Este contrato no define filtros ni paginación | — |
| Identidad | Se toma de la sesión; la petición no incluye `userId` | D2 A-2 |

*Ninguna fuente de diseño define esta operación: D2 §3 solo documenta el movimiento. Lo que la exige es el ticket T3.1 ("consultar el árbol de proyecto") **[Ticket]**.*

### 6.2 Respuesta correcta

**HTTP 200** con una lista de `CardNode` (Sección 4.2):

- Contiene **todas** las tarjetas del equipo `teamId`: las raíces y las subtareas de cualquier nivel **[Propuesta P3]**.
- La jerarquía se expresa con `parentId`, no anidando unos nodos dentro de otros **[Propuesta P3]**.
- La respuesta es la lista misma, sin un objeto que la envuelva. Así lo hace hoy el skeleton en `GET /api/items` **[Código]** (`item_controller.ts`, `list()`). Esta elección forma parte de **[Propuesta P3]**.
- Si el equipo no tiene tarjetas, la respuesta es `[]`.

**`pendingChildrenCount` en cada nodo [Propuesta P4]:**

- Es el número de subtareas **directas** de ese nodo, es decir, los nodos cuyo `parentId` es su `id`, que tienen `column` distinto de `DONE`.
- **No incluye** subtareas de niveles inferiores: una nieta pendiente no aumenta el `pendingChildrenCount` de su abuela.
- Es la misma definición de "subtarea pendiente" que usa RN-12 (RF-ARB-07 §2; Sección 5.2) y la que evalúa el servidor al mover a `DONE` (Sección 7.5).
- Se calcula en el momento de la lectura, también para los nodos en `DONE` (Sección 5.5).
- **No es** el `pendingCount` de `MoveCardResponse` (Sección 4.4): mide otra cosa y por eso tiene otro nombre. Ver la comparación en la Sección 7.6.

### 6.3 Garantías de la respuesta

| Garantía | Respaldo |
|---|---|
| Todas las tarjetas pertenecen al equipo `teamId` | D2 §1, decisión de interacción; D2 §3.1, invariante I-4 |
| Todo `parentId` distinto de `null` es el `id` de otro nodo **de la misma respuesta** | Se deduce de dos cosas: las subtareas son del mismo equipo que su padre (RN-06; D2 §3.5) y la respuesta incluye todas las tarjetas del equipo **[Propuesta P3]** |
| No hay ciclos: siguiendo `parentId` desde cualquier nodo se llega a una raíz | RN-11; D1 §3.2 (una tarjeta tiene como máximo un padre) |
| El `pendingChildrenCount` de cada nodo es igual al número de nodos de la misma respuesta cuyo `parentId` es su `id` y cuyo `column` no es `DONE`. Solo cuenta las subtareas directas, no las de niveles inferiores | La definición: RF-ARB-07 §2; D2 §3.5 ("sin nietas"). Que el campo exista y se calcule en el servidor: **[Propuesta P4]**. Que coincida con los nodos de la respuesta se deduce de que la respuesta incluye todas las tarjetas del equipo **[Propuesta P3]** |
| `pendingChildrenCount` se calcula en el momento de la lectura, también para las tarjetas en `DONE` | **[Propuesta P4]**; Secciones 4.2 y 5.5 |

### 6.4 Orden de los nodos **[Propuesta P14]**

La respuesta tiene un orden determinista, definido por tres claves:

1. `column`, en el orden fijo `TO_DO`, `IN_PROGRESS`, `DONE`.
2. `position`, de menor a mayor.
3. `id`, como desempate. Como el servidor no reacomoda posiciones (Sección 7.3), dos tarjetas de una misma columna pueden compartir posición.

Reglas para el cliente:

- La jerarquía **no depende del orden**: un nodo hijo puede aparecer antes que su padre.
- Al agrupar los hijos de un mismo padre, el cliente conserva el orden de la lista. Así los hermanos quedan ordenados con el mismo criterio que las raíces, y el criterio vive en un solo lugar.

*Por qué hace falta este orden: `position` solo ordena dentro de una columna (D2 §3.1, "posición dentro de la columna"), y D2 §3.5 aclara que la lectura interna de subtareas "no garantiza un orden". `Tarjeta` no tiene fecha de creación en el modelo entidad-relación, así que no hay otro dato para ordenar.*

*Nota para quien implemente la consulta: en la base las columnas se guardan como `por_hacer`, `en_progreso` y `hecho`. En orden alfabético quedarían en otra secuencia, así que el orden de columnas tiene que ser explícito.*

### 6.5 Reconstrucción del árbol en el cliente (informativa)

1. Indexar todos los nodos por `id`.
2. Recorrer la lista en su orden. Si `parentId` es `null`, el nodo es raíz; si no, se añade a los hijos del nodo cuyo `id` es `parentId`.

### 6.6 Ejemplo

Identificadores usados en los ejemplos de las Secciones 6 y 7 (valores ilustrativos):

| Elemento | `id` |
|---|---|
| Equipo A | `0a000000-0000-4000-8000-00000000000a` |
| Equipo B | `0b000000-0000-4000-8000-00000000000b` |
| P — "Implementar RF-ARB-07" (raíz) | `0c000000-0000-4000-8000-000000000001` |
| S1 — "Definir contratos JSON" (hija de P) | `0c000000-0000-4000-8000-000000000002` |
| S2 — "Escribir pruebas de RN-12" (hija de P) | `0c000000-0000-4000-8000-000000000003` |
| Q — "Preparar evidencias" (raíz, sin subtareas) | `0c000000-0000-4000-8000-000000000004` |
| X — tarjeta del equipo B | `0c000000-0000-4000-8000-000000000099` |

**Petición**

```http
GET /api/teams/0a000000-0000-4000-8000-00000000000a/cards HTTP/1.1
```

*Las credenciales de sesión no se muestran porque su mecanismo está pendiente de OQ-1.*

**Respuesta: HTTP 200**

```json
[
  {
    "id": "0c000000-0000-4000-8000-000000000003",
    "parentId": "0c000000-0000-4000-8000-000000000001",
    "title": "Escribir pruebas de RN-12",
    "column": "TO_DO",
    "position": 1,
    "pendingChildrenCount": 0
  },
  {
    "id": "0c000000-0000-4000-8000-000000000004",
    "parentId": null,
    "title": "Preparar evidencias",
    "column": "TO_DO",
    "position": 2,
    "pendingChildrenCount": 0
  },
  {
    "id": "0c000000-0000-4000-8000-000000000001",
    "parentId": null,
    "title": "Implementar RF-ARB-07",
    "column": "IN_PROGRESS",
    "position": 1,
    "pendingChildrenCount": 1
  },
  {
    "id": "0c000000-0000-4000-8000-000000000002",
    "parentId": "0c000000-0000-4000-8000-000000000001",
    "title": "Definir contratos JSON",
    "column": "DONE",
    "position": 1,
    "pendingChildrenCount": 0
  }
]
```

Árbol resultante y categorías (Sección 5.4, **[Interpretación]**):

| Nodo | Padre | `column` | `pendingChildrenCount` | Categoría |
|---|---|---|---|---|
| P | — | `IN_PROGRESS` | 1 (su subtarea directa S2 está en `TO_DO`) | BLOQUEADO |
| └ S2 | P | `TO_DO` | 0 (no tiene subtareas) | ABIERTO |
| └ S1 | P | `DONE` | 0 (no tiene subtareas) | CERRADO |
| Q | — | `TO_DO` | 0 (no tiene subtareas) | ABIERTO |

*S2 aparece en la lista antes que su padre P, por el orden de la Sección 6.4. Las raíces quedan en el orden Q, P y los hijos de P en el orden S2, S1, porque el cliente conserva el orden de la lista.*

*Este ejemplo no tiene subtareas de segundo nivel. Si S1 tuviera una hija en `TO_DO`, el `pendingChildrenCount` de S1 sería 1 y el de P seguiría siendo 1, porque P solo cuenta a S2, su única subtarea directa pendiente. La nieta no se suma a P (Sección 5.4, ejemplo de subtareas de niveles inferiores).*

### 6.7 Errores

Orden de evaluación: sesión, entrada y membresía. Como no hay una tarjeta concreta, esta operación no produce `CARD_NOT_FOUND`.

| Paso | Condición | HTTP | `code` | Respaldo |
|---|---|---|---|---|
| 1 | No hay sesión | 401 | `UNAUTHENTICATED` | **[Propuesta P8]**; depende de OQ-1 |
| 2 | `teamId` no es un UUID | 400 | `INVALID_INPUT` | Validación de entrada (RNF-SEG-03). Que vaya antes de la membresía se toma por analogía con D2 §3.1, porque D2 no define esta operación. El código HTTP: **[Propuesta P13]** |
| 3 | El usuario no es miembro del equipo, o el equipo no existe | 403 | `ACCESS_DENIED` | RN-01 y D2 §1 (toda operación de Dashboard verifica la membresía antes de ejecutarse); D2 §3.3 (equipo inexistente = ausente). El código HTTP: **[Propuesta P13]** |

**Ejemplo: `teamId` mal formado** — `GET /api/teams/equipo-a/cards` → **HTTP 400**

```json
{
  "code": "INVALID_INPUT",
  "error": "teamId no es un UUID"
}
```

**Ejemplo: usuario sin membresía en el equipo A** → **HTTP 403**

```json
{
  "code": "ACCESS_DENIED",
  "error": "El usuario no es miembro del equipo"
}
```

*En todos los ejemplos, solo `code` forma parte del contrato. El texto de `error` es ilustrativo y técnico (Sección 4.5) **[Propuesta P5]**. Las respuestas sin `code` (Sección 4.5) también pueden llegar en esta operación.*

### 6.8 Decisiones pendientes que afectan a esta sección

| ID | Tema | Dónde se aplica |
|---|---|---|
| P2 | Método y ruta; `teamId` en la ruta | 6.1 |
| P3 | Lista plana, sin envoltorio y con todas las tarjetas del equipo | 6.2, 6.3 |
| P4 | `pendingChildrenCount` por nodo, calculado en el servidor, solo con subtareas directas y también en `DONE` | 6.2, 6.3 |
| P5 | Formato de error `{ code, error }` | 6.7 |
| P8 | 401 con `UNAUTHENTICATED` | 6.7 |
| P13 | 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED` | 6.7 |
| P14 | Orden de los nodos: `column`, luego `position`, luego `id` | 6.4 |

---

## 7. Movimiento de una tarjeta

### 7.1 Operación

| Elemento | Especificación | Respaldo |
|---|---|---|
| Método y ruta | `POST /api/teams/{teamId}/cards/{cardId}/move` | **[Propuesta P2]** |
| Parámetros de ruta | `teamId` (string, UUID); `cardId` (string, UUID) | Los parámetros: D2 §3.1 (Input). Su ubicación en la ruta: **[Propuesta P2]** |
| Cuerpo | `MoveCardRequest` (Sección 4.3): `targetColumn` y `position` | D2 §3.1 (Input) |
| Identidad | `userId` se toma de la sesión; si el cuerpo lo incluye, se ignora | D2 A-2; D2 §3.1 |
| Cerrar una tarjeta | Es esta misma operación con `targetColumn: "DONE"` | RF-ARB-07 §4.3; D1 §3.4; D2 §3.1 |

*Código de éxito: este contrato exige **HTTP 200**, tanto para `MOVED` como para `BLOCKED`. NestJS responde 201 por defecto en los `POST` **[Código]** (comentario en `item_controller.ts`: "Nest responde 201 por defecto en POST"), así que con este método la implementación tiene que fijar el 200 de forma explícita. Si en P2 se aprueba `PATCH`, el valor por defecto de NestJS ya es 200 **[Esperado]**.*

### 7.2 Orden de evaluación

| Paso | Comprobación | Si falla | Respaldo |
|---|---|---|---|
| 1 | Hay sesión | 401 `UNAUTHENTICATED` | **[Propuesta P8]**. Ocurre antes de la operación (D2 A-2) |
| 2 | `teamId` y `cardId` son UUID; `targetColumn` es uno de los tres valores; `position` cumple la regla de la Sección 7.3 | 400 `INVALID_INPUT`. No se consulta la membresía | D2 §3.1 (fallos y ejemplo "Columna inexistente"); D1 §3.4, líneas 1-2. La regla de `position`: **[Decisión del contrato]** |
| 3 | El usuario es miembro de `teamId` | 403 `ACCESS_DENIED`. No se revela si la tarjeta existe | D2 §3.1; D1 §3.4, líneas 3-5 |
| 4 | La tarjeta `cardId` existe en el equipo `teamId` | 404 `CARD_NOT_FOUND`, también si la tarjeta es de otro equipo | D2 §3.2; D1 §3.4 (`moveCard`, líneas 1-3); 404: **[Ticket]** |
| 5 | Si `targetColumn` no es `DONE`: se guardan la columna y la posición | — | D2 §3.2; D1 §3.4 (`moveCard`, líneas 4-6) |
| 6 | Si `targetColumn` es `DONE`: se aplica RN-12 (Sección 7.5) | — | D1 §3.4 (`moveCard`, líneas 7-13) |

*Los pasos 2 y 3 los resuelve `BoardController` antes de invocar al servicio. El paso 4 y siguientes los resuelve `CardMoveService.moveCard` (D1 §3.3; D2 §3.2).*

### 7.3 Regla de `position` **[Decisión del contrato]**

| Aspecto | Regla | Respaldo |
|---|---|---|
| Tipo | Número JSON entero | D2 §3.1 (Input: `position : Integer`) |
| Rango válido | De 1 a 2 147 483 647, ambos incluidos | El mínimo 1 es coherente con los ejemplos de D2 §3.1, que usan `position = 1`. El máximo es el límite del tipo `int` de `Tarjeta.posicion` en el modelo entidad-relación, para que un valor mayor sea `INVALID_INPUT` y no un error de la base **[Por confirmar]** con el tipo que defina T1.1 |
| Valor fuera de rango, decimal, cadena, `null` o ausente | 400 `INVALID_INPUT`, antes de consultar la membresía | D2 §3.1 (fallos); Sección 7.2, paso 2 |
| Qué guarda el servidor | Exactamente el valor recibido, en la tarjeta movida | D2 §3.7 (`updateColumn(cardId, column, position)`) |
| Otras tarjetas | No se reacomodan: ninguna otra tarjeta cambia de posición, ni en la columna de origen ni en la de destino | D2 §3.1, invariante I-2; D2 §3.7 (solo cambia `cardId`) |
| Posiciones repetidas | Permitidas. Dos tarjetas de una misma columna pueden tener la misma posición; el orden entre ellas lo fija la Sección 6.4 | Consecuencia de la fila anterior |
| Resultado `BLOCKED` | No se guarda la posición ni ningún otro dato | ADR 0003; D2 §3.1 (postcondiciones) |

*El servidor no comprueba que la posición sea contigua ni que no supere el número de tarjetas de la columna destino. Comprobarlo exigiría leer la columna destino, una consulta que no forma parte de las operaciones de D2 §3.*

*Esta regla resuelve P6 y, dentro del alcance de este contrato, OQ-5. D2 §5 sigue listando OQ-5 como abierta hasta que se actualice. Consecuencia para la persistencia: la tabla de tarjetas no puede tener una restricción de unicidad sobre la posición dentro de una columna, porque las posiciones repetidas son válidas.*

### 7.4 Convención temporal al cerrar una tarjeta **[Decisión del contrato]**

Cuando el cliente cierra una tarjeta desde el árbol, o la mueve a otra columna sin que el usuario elija una posición, calcula `position` así:

> `position` = 1 + la mayor `position` entre los nodos de la última respuesta del árbol cuyo `column` es `targetColumn`, sin contar la propia tarjeta. Si no hay ninguno, `position` = 1.

- **Efecto:** la tarjeta queda al final de la columna destino.
- **Ejemplo con el árbol de la Sección 6.6:** en `DONE` solo está S1, con posición 1. Cerrar Q o P se envía con `position: 2`. Mover P a `TO_DO`, donde están S2 (1) y Q (2), se envía con `position: 3`.
- **Quién la usa:** es el criterio común para la interfaz del árbol (T4.1) y para las pruebas de integración y sus evidencias (T5.2), de modo que ambos envían exactamente la misma petición.
- **El servidor no la comprueba:** acepta cualquier posición válida según la Sección 7.3. Una petición enviada sin la interfaz, por ejemplo desde Postman, puede usar otro valor válido.
- **Concurrencia:** si dos miembros cierran tarjetas a la vez con el mismo árbol, ambas pueden quedar con la misma posición. Es válido (Sección 7.3) y el orden entre ellas lo fija la Sección 6.4 **[Propuesta P14]**.
- **Si el resultado es `BLOCKED`:** no se guarda nada; el siguiente intento recalcula la posición con un árbol actualizado.
- **Por qué es temporal:** rige hasta que el equipo defina cómo elige el usuario la posición dentro de una columna (CU-26) y si deben reacomodarse las demás tarjetas. Cambiarla no cambia la forma de la petición.

### 7.5 RN-12 al mover a `DONE`

1. El servidor lee las subtareas **directas** de la tarjeta (D2 §3.5).
2. Cuenta las que no están en `DONE` (D2 §3.6; RF-ARB-07 §2).
3. Si hay **una o más**: responde `BLOCKED` con ese número. La tarjeta sigue en su columna y no se modifica ningún dato (ADR 0003; AC-ARB-07.1, .3 y .4; D2 §3.1, postcondiciones).
4. Si hay **cero**, o la tarjeta no tiene subtareas: guarda `DONE` y la posición, y responde `MOVED` (AC-ARB-07.2; D2 §3.1, ejemplo "Padre sin subtareas").

Además:

- La lectura de las subtareas y el guardado deben ser una sola operación atómica (D2 §3.1, invariante I-3). El mecanismo para lograrlo **[Pendiente OQ-4]** es interno del servidor y no cambia el contrato.
- Mover una tarjeta nunca mueve a su padre ni a otra tarjeta (RN-13; D2 §3.1, invariante I-2).
- Cuando el destino no es `DONE`, no se aplica nada de lo anterior (Sección 5.3).

### 7.6 Respuestas

| HTTP | Situación | Cuerpo | Respaldo |
|---|---|---|---|
| 200 | Movimiento realizado | `{ "outcome": "MOVED", "pendingCount": 0 }` | D2 §3.1 (Output) |
| 200 | RN-12 impidió el cierre | `{ "outcome": "BLOCKED", "pendingCount": n }`, con n ≥ 1 | Que sea un resultado y no un fallo: D1 §3.2 (nota); D1 §3.3; D2 §3, convenciones; D2 §3.1 (Output). El código 200: **[Decisión del contrato]** |
| 400 | Entrada inválida | `{ "code": "INVALID_INPUT", "error": "..." }` | **[Propuesta P13]**, **[Propuesta P5]** |
| 401 | Sin sesión | `{ "code": "UNAUTHENTICATED", "error": "..." }` | **[Propuesta P8]**, **[Propuesta P5]** |
| 403 | No es miembro del equipo | `{ "code": "ACCESS_DENIED", "error": "..." }` | **[Propuesta P13]**, **[Propuesta P5]** |
| 404 | La tarjeta no existe en el equipo | `{ "code": "CARD_NOT_FOUND", "error": "..." }` | 404: **[Ticket]**. Cuerpo: **[Propuesta P5]** |
| 500 | Error interno | `{ "error": "Error interno del servidor" }` | **[Código]** (`app_exception_filter.ts`) |

**Los dos conteos:**

| | `pendingChildrenCount` del árbol (`CardNode`, Sección 6.2) | `pendingCount` de la respuesta de movimiento (`MoveCardResponse`, Sección 4.4) |
|---|---|---|
| Qué mide | Subtareas directas del nodo fuera de `DONE`, en el momento de la lectura | Con `BLOCKED`: subtareas directas fuera de `DONE` cuando se evaluó RN-12. Con `MOVED`: un valor fijo de 0 |
| ¿Describe siempre las subtareas? | Sí | Solo con `BLOCKED`. Con `MOVED` y destino distinto de `DONE`, no: el servidor no las lee (D2 §3.2) |
| Respaldo | **[Propuesta P4]** | D2 §3.1 y §3.2 (Output) |
| Uso por el cliente | Calcular las categorías de la Sección 5.4 | Armar el mensaje de `BLOCKED`. **No** debe usarse para actualizar el árbol |

> **Fuentes desactualizadas que no rigen este contrato.** Para el cierre bloqueado por RN-12, estas fuentes indican otra respuesta:
>
> | Fuente | Qué indica |
> |---|---|
> | `docs/diagramas/04-secuencia-cierre-padre.mmd`, línea 30 | `409 Conflicto (pendientes = n)` |
> | Ticket T3.1, criterio de aceptación | "400/422 Error de regla de negocio" |
> | Ticket T2.1, criterio de aceptación | El servicio "lanza una excepción controlada (ValidationError)" al bloquear, lo que con el filtro actual produce 400 con solo un texto |
>
> Están desactualizadas respecto a D1 y D2, que tratan `BLOCKED` como resultado del movimiento. Este contrato no las sigue: el cierre bloqueado es **HTTP 200** con `{ "outcome": "BLOCKED", "pendingCount": n }`.
>
> - En este contrato, "rechazo por RN-12" (ticket T3.2; AC-ARB-07.4: "el servidor rechaza la petición") significa esa respuesta 200 con `outcome: "BLOCKED"` y ningún dato modificado. No significa un 4xx.
> - Impacto: las pruebas en Postman de T3.2, el cliente HTTP de T5.1 y las evidencias de T5.2 deben esperar 200 y leer `outcome`. Un cliente que solo lea el cuerpo cuando la respuesta no es correcta (como `createItem` en `api.ts`) no detectaría el bloqueo.
> - Los textos de esos tickets deben corregirse en Jira para que las revisiones se hagan contra el mismo criterio. El diagrama 04 queda como registro histórico.

**Qué mecanismo corresponde a cada fallo:**

- **`ValidationError` (400 con `{ error }`) solo puede usarse para `INVALID_INPUT`.** No debe usarse para `BLOCKED`, porque cambiaría el código a 400 y se perdería `pendingCount`. Tampoco para `CARD_NOT_FOUND`, porque saldría 400 en lugar de 404. Incluso para `INVALID_INPUT`, con el filtro actual la respuesta saldría sin `code` (Sección 4.5), y este contrato lo exige **[Propuesta P5]**.
- **`CARD_NOT_FOUND` se traduce a HTTP 404 en la capa HTTP.** El servicio señala el fallo sin conocer HTTP (D1 §4: `CardMoveService` "no sabe nada de HTTP"), y D1 §3.3 asigna a `BoardController` armar la respuesta de `CARD_NOT_FOUND`. La respuesta debe ser 404 con `{ "code": "CARD_NOT_FOUND", "error": "..." }`; con el filtro actual eso exige una `HttpException` con ese estado y ese cuerpo (Sección 4.5).
- Este contrato no asigna quién implementa cada traducción.

### 7.7 Ejemplos

Estado de partida en todos los casos: el árbol de la Sección 6.6. La ruta base es `/api/teams/0a000000-0000-4000-8000-00000000000a/cards`. Las posiciones de E1, E2 y E3 siguen la convención de la Sección 7.4. E4 y E5 son peticiones directas y usan `position: 1`, que es un valor válido.

**E1. Cerrar una tarjeta sin subtareas → MOVED** (D2 §3.1, "Padre sin subtareas")

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000004/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 2
}
```

Respuesta: **HTTP 200**. Q queda en `DONE`, con posición 2.

```json
{
  "outcome": "MOVED",
  "pendingCount": 0
}
```

**E2. Cerrar un padre con una subtarea pendiente → BLOCKED** (AC-ARB-07.1)

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000001/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 2
}
```

Respuesta: **HTTP 200**. P sigue en `IN_PROGRESS` y no cambia ningún dato. La interfaz arma el mensaje "Tiene 1 subtarea pendiente".

```json
{
  "outcome": "BLOCKED",
  "pendingCount": 1
}
```

**E3. Mover a otra columna un padre con subtareas pendientes → MOVED** (D2 §3.2; Sección 5.3)

Misma ruta que E2, con este cuerpo. En `TO_DO` están S2 (1) y Q (2), así que la convención da 3:

```json
{
  "targetColumn": "TO_DO",
  "position": 3
}
```

Respuesta: **HTTP 200**. P pasa a `TO_DO` y no se leen sus subtareas. El 0 no significa que P no tenga pendientes: en el árbol, P sigue con `pendingChildrenCount: 1`.

```json
{
  "outcome": "MOVED",
  "pendingCount": 0
}
```

**E4. Tarjeta de otro equipo → CARD_NOT_FOUND** (D2 §3.1, "Tarjeta de otro equipo")

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000099/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 1
}
```

Respuesta: **HTTP 404**. X no cambia.

```json
{
  "code": "CARD_NOT_FOUND",
  "error": "La tarjeta no existe en el equipo"
}
```

**E5. Columna inexistente → INVALID_INPUT** (D2 §3.1, "Columna inexistente")

Misma ruta que E2, con este cuerpo:

```json
{
  "targetColumn": "ARCHIVADA",
  "position": 1
}
```

Respuesta: **HTTP 400 [Propuesta P13]**. No se consulta la membresía y P no cambia.

```json
{
  "code": "INVALID_INPUT",
  "error": "targetColumn no es una columna valida"
}
```

**E6. Sin sesión → UNAUTHENTICATED [Propuesta P8]**

Cualquier petición de movimiento sin una sesión activa recibe **HTTP 401**:

```json
{
  "code": "UNAUTHENTICATED",
  "error": "No hay una sesion activa"
}
```

*Solo `code`, `outcome` y `pendingCount` forman parte del contrato. El texto de `error` es ilustrativo **[Propuesta P5]**. El catálogo completo de casos, incluidos AC-ARB-07.3 (varias pendientes) y AC-ARB-07.4 (petición directa), está en la Sección 9.*

### 7.8 Correspondencia con el modelo interno

`MoveResult` es el resultado **interno** de `CardMoveService.moveCard` (D1 §3.2). La respuesta HTTP es otra estructura, y la construye `BoardController` (D1 §3.2, nota bajo el diagrama; D1 §3.3). La implementación de T2.1 se alinea con esta tabla: según los tickets, T2.1 depende de T3.1.

| Resultado interno | Quién lo produce | Respuesta HTTP |
|---|---|---|
| `MoveResult.success()`: `isMoved() = true`, `getPendingCount() = 0` | `CardMoveService.moveCard` | 200 `{ "outcome": "MOVED", "pendingCount": 0 }` |
| `MoveResult.blocked(n)`: `isMoved() = false`, `getPendingCount() = n` | `CardMoveService.moveCard` | 200 `{ "outcome": "BLOCKED", "pendingCount": n }` |
| Fallo `CARD_NOT_FOUND` (no es un `MoveResult`; D2 §3.2) | `CardMoveService.moveCard` lo señala sin conocer HTTP; la capa HTTP lo traduce (Sección 7.6) | 404 `{ "code": "CARD_NOT_FOUND", "error": "..." }` |
| Fallo `INVALID_INPUT` | `BoardController`, antes de invocar al servicio (D1 §3.4) | 400 **[Propuesta P13]** |
| Fallo `ACCESS_DENIED` | `BoardController`, antes de invocar al servicio (D1 §3.4) | 403 **[Propuesta P13]** |

Reglas que se derivan de las fuentes:

- `MoveResult` **no cambia** y el JSON **no** es su serialización (Sección 4.4).
- El valor `outcome` se obtiene **solo** de `isMoved()`, y `pendingCount` **solo** de `getPendingCount()` (D1 §3.2, nota).
- El servicio no lanza ninguna excepción para `BLOCKED`: devuelve `MoveResult.blocked(n)` (D1 §3.4, línea 11; D2 §3.2).
- El `pendingChildrenCount` del árbol (Sección 6.2) **no** sale de `MoveResult`: `MoveResult` solo existe como resultado de un movimiento. Cómo se calcula el `pendingChildrenCount` en el servidor no lo define este contrato.

### 7.9 Casos que este contrato no define

| Caso | Situación |
|---|---|
| Mover una tarjeta a la columna en la que ya está | **[Pendiente OQ-2]**. D2 §3.1 lo pone como precondición sin definir la respuesta |
| Mecanismo de atomicidad | **[Pendiente OQ-4]**. Es interno del servidor y no cambia el contrato |
| Aviso a los demás miembros cuando el resultado es `MOVED` | Excluido **[Propuesta P9]**. D2 §3.1 solo lo prevé con `MOVED` |
| Un padre en `DONE` que queda con una subtarea pendiente tras un movimiento | Se puede producir con esta operación (Sección 5.5) **[Pendiente OQ-3]** |
| Cómo elige el usuario una posición concreta dentro de una columna | Fuera de este contrato (CU-26). Mientras tanto rige la convención de la Sección 7.4 |

### 7.10 Decisiones que afectan a esta sección

**Pendientes**

| ID | Tema | Dónde se aplica |
|---|---|---|
| P2 | Método y ruta; `teamId` y `cardId` en la ruta. Con `POST` hay que fijar el 200 de forma explícita | 7.1 |
| P5 | Formato de error `{ code, error }` | 7.6, 7.7 |
| P8 | 401 con `UNAUTHENTICATED` | 7.2, 7.6, 7.7 (E6) |
| P9 | Exclusión del aviso en tiempo real | 7.9 |
| P13 | 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED` | 7.2, 7.6, 7.7 (E5), 7.8 |
| P14 | Orden de los nodos, del que depende el orden entre posiciones repetidas | 7.3, 7.4 (definida en 6.4) |

**Cerradas en esta versión**

| ID | Decisión | Dónde se aplica |
|---|---|---|
| P1 | `BLOCKED` con HTTP 200; se descarta 409/422 | 7.6, 7.7 (E2), 7.8 |
| P6 y OQ-5 (en este contrato) | Regla de `position` | 7.3 |
| — | Convención temporal al cerrar una tarjeta | 7.4 |

*La lista consolidada de decisiones irá en la Sección 11.*

---

## 8. Catálogo de errores

### 8.1 Errores con `code`

Todos usan el cuerpo `ErrorResponse` (Sección 4.5): `{ "code": "<code>", "error": "<descripción técnica>" }` **[Propuesta P5]**. Solo `code` forma parte del contrato; el texto de `error` no se muestra al usuario.

| `code` | HTTP | Operaciones | Cuándo ocurre | Estado de los datos | Respaldo |
|---|---|---|---|---|---|
| `UNAUTHENTICATED` | 401 | Consulta del árbol y movimiento | No hay una sesión activa | Sin cambios | **[Propuesta P8]**; depende de OQ-1 |
| `INVALID_INPUT` | 400 | Consulta del árbol y movimiento | `teamId` o `cardId` no son UUID; `targetColumn` no es uno de los tres valores de la Sección 4.1; `position` no cumple la Sección 7.3 | Sin cambios. No se consulta la membresía | El fallo: D2 §3.1. El código HTTP: **[Propuesta P13]** |
| `ACCESS_DENIED` | 403 | Consulta del árbol y movimiento | El usuario no es miembro de `teamId`, o el equipo no existe. No revela si la tarjeta existe | Sin cambios | El fallo: D2 §3.1 y §3.3. El código HTTP: **[Propuesta P13]** |
| `CARD_NOT_FOUND` | 404 | Solo movimiento | No existe una tarjeta `cardId` en el equipo `teamId`, incluida una tarjeta que existe en otro equipo | Sin cambios | El fallo: D2 §3.2. El código HTTP: **[Ticket]** |

**Orden de evaluación.** Si se cumplen varias condiciones a la vez, se responde la primera de esta lista: `UNAUTHENTICATED`, `INVALID_INPUT`, `ACCESS_DENIED`, `CARD_NOT_FOUND` (Secciones 6.7 y 7.2; D1 §3.4).

*`BLOCKED` no figura en este catálogo porque no es un error: es una respuesta HTTP 200 (Sección 7.6).*

### 8.2 Respuestas de error sin `code`

El cliente puede recibir respuestas de error que no siguen `ErrorResponse`. Las cuatro primeras filas son las de la Sección 4.5; las dos últimas completan los casos que debe manejar el cliente.

| Caso | Qué recibe el cliente | Tipo |
|---|---|---|
| Error interno | HTTP 500 con `{ "error": "Error interno del servidor" }` | **[Código]** |
| Ruta inexistente | HTTP 404 con el cuerpo por defecto de NestJS: `{ "message": "Cannot <MÉTODO> <ruta>", "error": "Not Found", "statusCode": 404 }` | **[Esperado]** |
| La API no responde y el proxy de Vite devuelve el error | Respuesta sin cuerpo JSON | La existencia del caso: **[Código]**. El código HTTP exacto: **[Esperado]** |
| JSON mal formado en el cuerpo de la petición | HTTP 400 producido antes de llegar al controlador; su cuerpo no se ha verificado | **[Esperado]** |
| `INVALID_INPUT` producido con `ValidationError` y el filtro actual | HTTP 400 con `{ "error": "<mensaje>" }`, sin `code` (Secciones 4.5 y 7.6) | **[Código]** |
| El navegador no puede contactar con el servidor de desarrollo | No hay respuesta HTTP: `fetch` lanza una excepción | **[Esperado]** |

*Un mismo código HTTP puede llegar con o sin `code`: un 404 puede ser `CARD_NOT_FOUND` o una ruta inexistente, y un 400 puede ser `INVALID_INPUT` o un JSON mal formado. Por eso el cliente decide por `code`, no solo por el código HTTP.*

### 8.3 Reglas de interpretación para el cliente (`frontend/src/api.ts`)

| Paso | Condición | Clasificación | Qué hace el cliente |
|---|---|---|---|
| 1 | `fetch` lanza una excepción | Error de conexión | Mensaje genérico de conexión |
| 2 | `response.ok` (HTTP 200) | Respuesta correcta | Consulta del árbol: lee la lista de `CardNode`. Movimiento: lee `MoveCardResponse` y decide por `outcome`. `MOVED` es un movimiento realizado. `BLOCKED` **no es un error**: es un resultado con `pendingCount` |
| 3 | `!response.ok` y el cuerpo es JSON con un `code` de la Sección 8.1 | Error de negocio | Mensaje específico para ese `code` **[Propuesta P5]** |
| 4 | `!response.ok` y el cuerpo no es JSON, no tiene `code` o tiene un `code` desconocido | Error genérico | Mensaje genérico. Si el código HTTP es 5xx, el mensaje indica un fallo del servidor |

Reglas adicionales:

- **El texto de `error` nunca se muestra al usuario.** Solo sirve para registro y depuración (Sección 4.5). El texto visible lo redacta la interfaz (RNF-USA-04; ticket T5.1).
- **En el movimiento, el cuerpo se lee también cuando `response.ok`.** El patrón de `createItem` en `api.ts`, que solo lee el cuerpo cuando la respuesta no es correcta, no detectaría `BLOCKED` (Sección 7.6).
- **Una respuesta 200 cuyo cuerpo no se puede leer como JSON, o que no tiene la forma de la Sección 4, se trata como error genérico [Decisión del contrato].**
- **El cliente no usa el `pendingCount` del movimiento para actualizar el árbol** (Sección 4.4).

**Qué debe comunicar la interfaz en cada caso del movimiento.** D2 §1.1 describe la respuesta de la aplicación web a cada resultado. La redacción concreta de cada mensaje corresponde a T5.1.

| Resultado | Qué hace la aplicación web | Respaldo |
|---|---|---|
| `MOVED` | La tarjeta queda en la columna destino | D2 §1.1 |
| `BLOCKED` | Devuelve la tarjeta a su columna y muestra "Tiene n subtareas pendientes", con n = `pendingCount` | D2 §1.1; AC-ARB-07.1 y AC-ARB-07.3; ADR 0003 |
| `INVALID_INPUT` | Devuelve la tarjeta e indica el dato inválido | D2 §1.1 |
| `ACCESS_DENIED` | Devuelve la tarjeta e informa que no tiene acceso | D2 §1.1 |
| `CARD_NOT_FOUND` | Devuelve la tarjeta e informa que ya no existe | D2 §1.1 |
| `UNAUTHENTICATED` | Ninguna fuente lo describe. Mensaje que pida iniciar sesión | **[Propuesta P8]** |
| Errores sin `code` y de conexión | Devuelve la tarjeta y muestra un mensaje genérico | Por analogía con los fallos de D2 §1.1 |

---

## 9. Ejemplos completos

### 9.1 Datos de partida

Todos los casos de esta sección parten del árbol de la Sección 9.2, salvo el de la Sección 9.4, que es una secuencia. Los identificadores son ilustrativos. El equipo A es el de la Sección 6.6.

| Usuario | Situación |
|---|---|
| ana | Miembro del equipo A, con sesión activa. Envía todas las peticiones salvo las de las Secciones 9.9 y 9.10 |
| luis | Usuario con sesión activa que no es miembro del equipo A |

*Los nombres ana y luis son los de los ejemplos de D2 §3.1. Las credenciales de sesión no se muestran porque su mecanismo está pendiente de OQ-1.*

| Elemento | `id` | Padre | `column` | `position` |
|---|---|---|---|---|
| R1 — "Entregar RF-ARB-07" | `0d000000-0000-4000-8000-000000000101` | — | `IN_PROGRESS` | 1 |
| C1 — "Tablas SQL" | `0d000000-0000-4000-8000-000000000102` | R1 | `DONE` | 1 |
| C2 — "Contratos JSON" | `0d000000-0000-4000-8000-000000000103` | R1 | `DONE` | 2 |
| C3 — "Revisión de diseño" | `0d000000-0000-4000-8000-000000000104` | R1 | `DONE` | 3 |
| C4 — "Controlador" | `0d000000-0000-4000-8000-000000000105` | R1 | `TO_DO` | 1 |
| C5 — "Cliente HTTP" | `0d000000-0000-4000-8000-000000000106` | R1 | `IN_PROGRESS` | 3 |
| N1 — "Pruebas en Postman" | `0d000000-0000-4000-8000-000000000107` | C4 | `TO_DO` | 2 |
| R2 — "Maqueta del árbol" | `0d000000-0000-4000-8000-000000000111` | — | `IN_PROGRESS` | 2 |
| D1 — "Estilos de estados" | `0d000000-0000-4000-8000-000000000112` | R2 | `IN_PROGRESS` | 4 |
| Tarjeta inexistente | `0d000000-0000-4000-8000-000000000999` | — | — | — |

### 9.2 Consulta del árbol con subtareas de segundo nivel

```http
GET /api/teams/0a000000-0000-4000-8000-00000000000a/cards HTTP/1.1
```

Respuesta: **HTTP 200**, ordenada según la Sección 6.4 **[Propuesta P14]**.

```json
[
  {
    "id": "0d000000-0000-4000-8000-000000000105",
    "parentId": "0d000000-0000-4000-8000-000000000101",
    "title": "Controlador",
    "column": "TO_DO",
    "position": 1,
    "pendingChildrenCount": 1
  },
  {
    "id": "0d000000-0000-4000-8000-000000000107",
    "parentId": "0d000000-0000-4000-8000-000000000105",
    "title": "Pruebas en Postman",
    "column": "TO_DO",
    "position": 2,
    "pendingChildrenCount": 0
  },
  {
    "id": "0d000000-0000-4000-8000-000000000101",
    "parentId": null,
    "title": "Entregar RF-ARB-07",
    "column": "IN_PROGRESS",
    "position": 1,
    "pendingChildrenCount": 2
  },
  {
    "id": "0d000000-0000-4000-8000-000000000111",
    "parentId": null,
    "title": "Maqueta del árbol",
    "column": "IN_PROGRESS",
    "position": 2,
    "pendingChildrenCount": 1
  },
  {
    "id": "0d000000-0000-4000-8000-000000000106",
    "parentId": "0d000000-0000-4000-8000-000000000101",
    "title": "Cliente HTTP",
    "column": "IN_PROGRESS",
    "position": 3,
    "pendingChildrenCount": 0
  },
  {
    "id": "0d000000-0000-4000-8000-000000000112",
    "parentId": "0d000000-0000-4000-8000-000000000111",
    "title": "Estilos de estados",
    "column": "IN_PROGRESS",
    "position": 4,
    "pendingChildrenCount": 0
  },
  {
    "id": "0d000000-0000-4000-8000-000000000102",
    "parentId": "0d000000-0000-4000-8000-000000000101",
    "title": "Tablas SQL",
    "column": "DONE",
    "position": 1,
    "pendingChildrenCount": 0
  },
  {
    "id": "0d000000-0000-4000-8000-000000000103",
    "parentId": "0d000000-0000-4000-8000-000000000101",
    "title": "Contratos JSON",
    "column": "DONE",
    "position": 2,
    "pendingChildrenCount": 0
  },
  {
    "id": "0d000000-0000-4000-8000-000000000104",
    "parentId": "0d000000-0000-4000-8000-000000000101",
    "title": "Revisión de diseño",
    "column": "DONE",
    "position": 3,
    "pendingChildrenCount": 0
  }
]
```

Árbol resultante y categorías (Sección 5.4, **[Interpretación]**):

| Nodo | `column` | `pendingChildrenCount` | Por qué | Categoría |
|---|---|---|---|---|
| R1 | `IN_PROGRESS` | 2 | Subtareas directas fuera de `DONE`: C4 y C5 | BLOQUEADO |
| └ C4 | `TO_DO` | 1 | Su subtarea directa N1 está en `TO_DO` | BLOQUEADO |
| &nbsp;&nbsp;└ N1 | `TO_DO` | 0 | No tiene subtareas | ABIERTO |
| └ C5 | `IN_PROGRESS` | 0 | No tiene subtareas | ABIERTO |
| └ C1, C2, C3 | `DONE` | 0 | No tienen subtareas | CERRADO |
| R2 | `IN_PROGRESS` | 1 | Su subtarea directa D1 está en `IN_PROGRESS` | BLOQUEADO |
| └ D1 | `IN_PROGRESS` | 0 | No tiene subtareas | ABIERTO |

*N1 es nieta de R1 y está pendiente, pero no se suma al `pendingChildrenCount` de R1: R1 vale 2, no 3, porque solo cuentan sus subtareas directas (Sección 5.2). N1 sí cuenta para su padre directo, C4.*

### 9.3 AC-ARB-07.1 — Cierre bloqueado con una subtarea pendiente

R2 tiene una sola subtarea directa, D1, en `IN_PROGRESS`. En `DONE` las posiciones llegan hasta 3, así que la convención de la Sección 7.4 da 4.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 4
}
```

Respuesta: **HTTP 200**. R2 sigue en `IN_PROGRESS` y no cambia ningún dato. La interfaz devuelve la tarjeta y muestra "Tiene 1 subtarea pendiente".

```json
{
  "outcome": "BLOCKED",
  "pendingCount": 1
}
```

### 9.4 AC-ARB-07.2 — Cierre permitido tras terminar las subtareas

Secuencia de tres pasos sobre el árbol de la Sección 9.2.

**Paso 1.** Mover D1, que no tiene subtareas, a `DONE`. La convención da 4.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000112/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 4
}
```

Respuesta: **HTTP 200**. D1 queda en `DONE`, con posición 4. R2 no se mueve (RN-13).

```json
{
  "outcome": "MOVED",
  "pendingCount": 0
}
```

**Paso 2.** Leer de nuevo el árbol (Sección 9.2). Respecto a la lectura anterior cambian dos nodos: D1 pasa a `"column": "DONE"` con `"position": 4`, y R2 pasa a `"pendingChildrenCount": 0`, es decir, a la categoría ABIERTO. La respuesta del paso 1 no informaba este cambio de R2 (Sección 5.4).

**Paso 3.** Cerrar R2. En `DONE` las posiciones llegan ahora hasta 4, así que la convención da 5.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 5
}
```

Respuesta: **HTTP 200**. R2 queda en `DONE`, con posición 5.

```json
{
  "outcome": "MOVED",
  "pendingCount": 0
}
```

### 9.5 AC-ARB-07.3 — Varias subtareas pendientes

R1 tiene cinco subtareas directas: tres en `DONE`, C4 en `TO_DO` y C5 en `IN_PROGRESS`. La convención da 4.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000101/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 4
}
```

Respuesta: **HTTP 200**. R1 sigue en `IN_PROGRESS`. La interfaz muestra "Tiene 2 subtareas pendientes".

```json
{
  "outcome": "BLOCKED",
  "pendingCount": 2
}
```

*El valor es 2 y no 3: la nieta pendiente N1 no se cuenta (Sección 7.5).*

### 9.6 AC-ARB-07.4 — Petición directa al servidor

La misma situación de la Sección 9.3, enviada sin pasar por la interfaz, por ejemplo desde Postman. La petición usa una posición válida que no sigue la convención y además incluye un `userId` ajeno.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 1,
  "userId": "0e000000-0000-4000-8000-0000000000ff"
}
```

Respuesta: **HTTP 200**. El servidor aplica RN-12 igual que en la Sección 9.3: R2 no cambia de columna y ningún dato queda modificado. El `userId` del cuerpo se ignora; la identidad es la de la sesión de ana (Sección 3).

```json
{
  "outcome": "BLOCKED",
  "pendingCount": 1
}
```

*Este es el "rechazo" de AC-ARB-07.4 en este contrato: una respuesta 200 con `outcome: "BLOCKED"` y ningún dato modificado (Sección 7.6).*

### 9.7 Movimiento a una columna distinta de `DONE` con subtareas pendientes

Mover R1 a `TO_DO`. En `TO_DO` están C4 (1) y N1 (2), así que la convención da 3.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000101/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "TO_DO",
  "position": 3
}
```

Respuesta: **HTTP 200**. R1 pasa a `TO_DO` sin que se lean sus subtareas (D2 §3.2). En la siguiente lectura del árbol, R1 sigue con `pendingChildrenCount: 2` y en la categoría BLOQUEADO.

```json
{
  "outcome": "MOVED",
  "pendingCount": 0
}
```

### 9.8 Error 400 — Posición inválida

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 0
}
```

Respuesta: **HTTP 400 [Propuesta P13]**. `position` es menor que 1 (Sección 7.3). No se consulta la membresía y R2 no cambia.

```json
{
  "code": "INVALID_INPUT",
  "error": "position debe ser un entero entre 1 y 2147483647"
}
```

### 9.9 Error 401 — Sin sesión

La misma petición de la Sección 9.3, enviada sin una sesión activa.

Respuesta: **HTTP 401 [Propuesta P8]**. No se evalúa nada más.

```json
{
  "code": "UNAUTHENTICATED",
  "error": "No hay una sesion activa"
}
```

### 9.10 Error 403 — Usuario que no es miembro del equipo

luis envía la misma petición de la Sección 9.3.

Respuesta: **HTTP 403 [Propuesta P13]**. R2 no cambia. Si luis enviara la petición con la tarjeta inexistente de la Sección 9.11, recibiría la misma respuesta, porque la membresía se comprueba antes de buscar la tarjeta.

```json
{
  "code": "ACCESS_DENIED",
  "error": "El usuario no es miembro del equipo"
}
```

### 9.11 Error 404 — Tarjeta inexistente

ana intenta mover una tarjeta que no existe en ningún equipo. El caso de una tarjeta de otro equipo está en la Sección 7.7 (E4) y responde igual.

```http
POST /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000999/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 4
}
```

Respuesta: **HTTP 404**. Ningún dato cambia.

```json
{
  "code": "CARD_NOT_FOUND",
  "error": "La tarjeta no existe en el equipo"
}
```

### 9.12 Cobertura

| Caso | Sección | Otros ejemplos | Respaldo |
|---|---|---|---|
| AC-ARB-07.1: una subtarea pendiente | 9.3 | 7.7 (E2) | RF-ARB-07 §4.2 |
| AC-ARB-07.2: cierre permitido tras terminar las subtareas | 9.4 | 7.7 (E1, tarjeta sin subtareas) | RF-ARB-07 §4.2 |
| AC-ARB-07.3: varias subtareas pendientes | 9.5 | — | RF-ARB-07 §4.2 |
| AC-ARB-07.4: petición directa al servidor | 9.6 | — | RF-ARB-07 §4.2 |
| Movimiento fuera de `DONE` con subtareas pendientes | 9.7 | 7.7 (E3) | D2 §3.2 |
| Árbol con subtareas de segundo nivel | 9.2 | 6.6 | RF-ARB-07 §2; D2 §3.5 |
| Error 400 | 9.8 | 6.7 (`teamId`), 7.7 (E5, columna) | D2 §3.1 |
| Error 401 | 9.9 | 7.7 (E6) | **[Propuesta P8]** |
| Error 403 | 9.10 | 6.7 | D2 §3.1 |
| Error 404 | 9.11 | 7.7 (E4, tarjeta de otro equipo) | D2 §3.1; **[Ticket]** |

*En todos los ejemplos, solo `code`, `outcome`, `pendingCount` y los campos de `CardNode` forman parte del contrato. El texto de `error` es ilustrativo **[Propuesta P5]**.*

---

## 10. Correspondencia con el diseño

La correspondencia entre `MoveResult`, los fallos de dominio y las respuestas HTTP está en la Sección 7.8, y esta sección no la repite. Aquí se resume qué exige el contrato a cada frente de trabajo. Los frentes se identifican por los tickets; esta sección no asigna tareas nuevas a ninguna persona.

### 10.1 Persistencia en PostgreSQL (T1.1, T1.2)

- **No existe una columna ni un valor "bloqueado".** La tarjeta guarda solo su columna (`por_hacer`, `en_progreso`, `hecho`); "bloqueado" se calcula (Sección 5.4; D2 §2.1 y §2.4). El ticket T1.1 pide lo contrario y debe corregirse (Sección 11.4).
- **Sin restricción `UNIQUE` sobre la posición dentro de una columna.** Las posiciones repetidas son válidas (Sección 7.3).
- **`posicion` debe admitir enteros de 1 a 2 147 483 647** **[Por confirmar]** con el tipo que se defina (Sección 7.3).
- **`titulo` no nulo** **[Por confirmar]** (Sección 4.2).
- **El orden de columnas es explícito**, no alfabético (Sección 6.4).
- **Toda lectura y escritura filtra por equipo** (D2 §1; D2 §3.1, invariante I-4).
- **Lectura del árbol.** La consulta de la Sección 6 necesita todas las tarjetas del equipo, con título y padre, y el `pendingChildrenCount` de cada una. Las operaciones de `CardRepository` en D1 §3.2 y D2 §3 son `findById`, `findDirectSubtasks` y `updateColumn`; ninguna cubre esta lectura. Los tickets T1.2 ("obtener nodos/hijos") y T3.2 ("GET árbol/nodos") la mencionan, pero no fijan quién calcula `pendingChildrenCount` (P4, Sección 11). Se calcule donde se calcule, usa la definición de la Sección 5.2, la misma que aplica RN-12.
- **Atomicidad** de la lectura de subtareas y el guardado al cerrar **[Pendiente OQ-4]** (Sección 7.5).

### 10.2 Lógica de negocio (T2.1, T2.2)

- **RN-12 devuelve `MoveResult.blocked(n)`**, sin lanzar ninguna excepción y sin `ValidationError` (Secciones 7.6 y 7.8; D1 §3.4). El ticket T2.1 pide lo contrario y debe corregirse (Sección 11.4).
- **`CARD_NOT_FOUND` se señala sin conocer HTTP** (D1 §4), con un mecanismo que la capa HTTP pueda traducir a 404. `ValidationError` no sirve para esto, porque el filtro la convierte en 400 (Sección 7.6).
- **Si el destino no es `DONE`, no se leen las subtareas** (D2 §3.2).
- **Solo cuentan las subtareas directas** (Sección 5.2).
- **Se guarda la posición recibida y no se reacomodan otras tarjetas** (Sección 7.3). El servicio no valida la entrada ni la membresía: lo hace `BoardController` antes de invocarlo (D2 §3.2, precondiciones).
- **T2.2** conecta el repositorio real; no cambia nada de este contrato.

### 10.3 Controlador (T3.2)

- **Rutas y métodos** de las Secciones 6.1 y 7.1 **[Propuesta P2]**. Con `POST`, el código 200 se fija de forma explícita, porque NestJS responde 201 por defecto (Sección 7.1).
- **Orden de evaluación** de la Sección 7.2. `userId` sale de la sesión y el del cuerpo se ignora (Sección 3).
- **La respuesta del movimiento se construye a partir de `MoveResult`** según la Sección 7.8; la instancia no se devuelve tal cual.
- **`CARD_NOT_FOUND` → HTTP 404** con `{ code, error }` (Sección 7.6; D1 §3.3).
- **`ValidationError` solo para `INVALID_INPUT`**, y con el filtro actual esa respuesta sale sin `code` (Sección 7.6).
- **La consulta del árbol** devuelve la lista completa del equipo, en el orden de la Sección 6.4 **[Propuesta P14]**.
- **Pruebas en Postman:** el "rechazo por RN-12" se comprueba como HTTP 200 con `outcome: "BLOCKED"` (Sección 7.6). Los casos de la Sección 9 sirven como guion.

### 10.4 Interfaz del árbol (T4.1, T4.2)

- **El árbol se reconstruye a partir de la lista plana**, conservando su orden (Sección 6.5).
- **Las categorías ABIERTO, BLOQUEADO y CERRADO se calculan** con `column` y `pendingChildrenCount` (Sección 5.4). El servidor no envía un estado "bloqueado".
- **El `pendingCount` de la respuesta de movimiento no actualiza el árbol** (Sección 4.4). Cómo y cuándo se obtiene un árbol actualizado no lo define este contrato (Sección 5.4).
- **La posición al cerrar sigue la convención de la Sección 7.4.**
- **Ante `BLOCKED` o un fallo, la tarjeta vuelve a su columna** (Sección 8.3; D2 §1.1; ADR 0003).
- Los datos que reciben los componentes parametrizados de T4.2 (la lista de nodos, el mensaje de error y el estado de carga) usan los tipos de la Sección 4.

### 10.5 Cliente HTTP e integración (T5.1, T5.2)

- **Los tipos de `api.ts` son los de la Sección 4:** `CardNode` (con `pendingChildrenCount`), `MoveCardRequest`, `MoveCardResponse` (con `pendingCount`) y `ErrorResponse`.
- **Las respuestas se interpretan según la Sección 8.3.** En el movimiento, el cuerpo se lee también cuando `response.ok`.
- **Los mensajes visibles se redactan a partir de `code` y de `pendingCount`**; el texto de `error` no se muestra (Sección 8.3).
- **Las posiciones siguen la convención de la Sección 7.4.**
- **Las evidencias de extremo a extremo** usan los casos de la Sección 9 y esperan HTTP 200 para `BLOCKED`.

---

## 11. Decisiones pendientes

### 11.1 Propuestas pendientes de aprobación

| ID | Tema | Propuesta actual | Secciones | Afecta a |
|---|---|---|---|---|
| P2 | Métodos y rutas | `GET /api/teams/{teamId}/cards` y `POST /api/teams/{teamId}/cards/{cardId}/move`; `teamId` y `cardId` en la ruta | 2.2, 3, 4.3, 6.1, 7.1 | T3.2, T5.1 |
| P3 | Forma de la respuesta del árbol | Lista plana sin envoltorio, con todas las tarjetas del equipo | 4.2, 6.2, 6.3 | T1.2, T3.2, T4.1, T5.1 |
| P4 | Conteo del árbol | `pendingChildrenCount` en cada nodo, calculado en el servidor, solo con subtareas directas y también en `DONE`. Falta definir quién lo calcula en el servidor (Sección 10.1) | 4.2, 5.4, 5.5, 6.2, 6.3 | T1.2, T3.2, T4.1, T5.1 |
| P5 | Formato de error | `{ "code": "...", "error": "..." }`, con `error` como descripción técnica | 4.5, 7.6, 8 | T3.2, T5.1 |
| P8 | Respuesta sin sesión | HTTP 401 con `UNAUTHENTICATED`; depende de OQ-1 | 1, 4.6, 6.7, 7.2, 8 | T3.2, T5.1 |
| P9 | Aviso en tiempo real | Excluirlo de este contrato. Deja sin cubrir el paso 5 de RF-ARB-07 §4.3 | 1, 7.9 | Todo el equipo |
| P10 | Aprobadores | El ticket pide Deisy, David y Fredy; la tabla de revisores, solo Deisy | 0, 12 | — |
| P11 | Ubicación del documento | `docs/design/03_Contratos_JSON_RF-ARB-07.md` | 0 | — |
| P13 | Códigos HTTP de dos fallos | 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED` | 4.6, 6.7, 7.6, 8 | T3.2, T5.1 |
| P14 | Orden de los nodos | `column` (`TO_DO`, `IN_PROGRESS`, `DONE`), luego `position`, luego `id` | 6.4, 7.3, 7.4 | T1.2, T3.2, T4.1 |

### 11.2 Preguntas abiertas de D2

| ID | Pregunta | Efecto en el contrato | Secciones |
|---|---|---|---|
| OQ-1 | Dónde se guarda la sesión, cómo se invalida y quién es su dueño | Condiciona P8 y el mecanismo de identidad | 1, 4.6, 6.7, 7.2 |
| OQ-2 | Qué ocurre al mover una tarjeta a la columna en la que ya está | Respuesta no definida | 5.3, 7.9 |
| OQ-3 | Qué hacer con un padre en `DONE` que queda con una subtarea pendiente | El contrato solo lo representa; no lo resuelve | 5.5, 7.9 |
| OQ-4 | Cómo se logra que la lectura de subtareas y el guardado sean atómicos | Interno del servidor; no cambia el contrato | 7.5, 7.9, 10.1 |

*OQ-5 queda resuelta dentro de este contrato (Sección 7.3), pero D2 §5 la sigue listando como abierta (Sección 11.4).*

### 11.3 Puntos por confirmar

| Punto | Debe confirmarlo | Sección |
|---|---|---|
| `Tarjeta.titulo` no admite nulos | Quien defina la tabla (T1.1) | 4.2 |
| Tipo de `Tarjeta.posicion` y su valor máximo (2 147 483 647 si es `int`) | Quien defina la tabla (T1.1) | 7.3 |
| Identificador de Jira de T3.1 | Autor | 0 |

### 11.4 Acciones fuera de este documento

| Acción | Motivo | Sección |
|---|---|---|
| Corregir el criterio del ticket T1.1 que pide una columna de estado con "bloqueado" | Contradice D2 §2.1 y §2.4 | 5.4, 10.1 |
| Corregir el criterio del ticket T2.1 que pide lanzar `ValidationError` al bloquear | Contradice D1 y D2; cambiaría el código a 400 y perdería `pendingCount` | 7.6, 10.2 |
| Corregir el ticket T3.1: los códigos 400/422 para RN-12 y la autoría "en conjunto con Deisy" | El contrato responde 200 para `BLOCKED`; el autor es Hare | 0, 7.6 |
| Actualizar D2 §5 para reflejar la regla de `position` | OQ-5 queda resuelta en este contrato | 7.3 |
| Definir cómo `INVALID_INPUT` llega con `code` | Con el filtro actual, `ValidationError` produce `{ error }` sin `code` | 7.6, P5 |

*Este documento no asigna quién realiza estas acciones.*

### 11.5 Decisiones cerradas

| ID | Decisión | Sección |
|---|---|---|
| P1 | `BLOCKED` con HTTP 200 y `{ "outcome": "BLOCKED", "pendingCount": n }`; se descarta 409/422 | 7.6 |
| P6 y OQ-5 (en este contrato) | Regla de `position`: entero de 1 a 2 147 483 647; se guarda el valor recibido sin reacomodar otras tarjetas | 7.3 |
| — | El conteo del árbol se llama `pendingChildrenCount`; `pendingCount` queda solo en `MoveCardResponse` | 4.2 |
| — | Convención temporal para elegir `position` al cerrar una tarjeta | 7.4 |
| — | `MoveResult` no cambia; `BoardController` construye la respuesta a partir de él | 7.8 (D1 §3.2 y §3.3) |

*Los identificadores P7 y P12 se usaron durante la redacción y no aparecen en el documento: P7 (mover a la misma columna) se trata como OQ-2, y P12 (correspondencia entre `MoveResult` y la respuesta) quedó resuelta siguiendo D1, en la última fila de esta tabla.*

---

## 12. Registro de aprobaciones y cambios

### 12.1 Aprobación

| Integrante | Relación con el contrato | Estado | Fecha |
|---|---|---|---|
| Deisy Viviana Lara Sisa | Consulta y revisión. Aprobadora según el ticket T3.1 y la tabla de revisores. Implementa T5.1 y T5.2 | Pendiente | — |
| David Esteban Raigosa Socha | Aprobador según el ticket T3.1. Implementa T2.1 y T2.2 | Pendiente | — |
| Fredy Humberto Garzon Salgado | Aprobador según el ticket T3.1. Implementa T3.2 y T4.2 | Pendiente | — |
| Silvana Ramirez Ardila | Implementa T1.1 y T1.2, afectadas por las Secciones 7.3 y 10.1. No figura como aprobadora en el ticket T3.1; su aprobación depende de P10 | Pendiente | — |

*La lista definitiva de aprobadores es P10. El documento queda aprobado cuando la firmen todos los que el equipo defina en P10.*

### 12.2 Historial de versiones

| Versión | Cambios |
|---|---|
| v0.1 | Borrador inicial |
| v0.2 | Ajustes de la revisión del PR de T3.1: `BLOCKED` con HTTP 200 y nota sobre las fuentes desactualizadas; `pendingChildrenCount` en el árbol; desacople del código sin fusionar; regla de `position`; convención temporal de cierre; tabla de estado por sección |
| v0.3 | Secciones 8 a 12. En la Sección 0, eliminación del hash de `main` y paso de todas las secciones a Candidata |

*Las fechas de cada versión se registran al publicar el documento.*
