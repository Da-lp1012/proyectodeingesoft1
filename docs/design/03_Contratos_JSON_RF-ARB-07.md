# Slackless — Contratos JSON de RF-ARB-07 (T3.1)

## 0. Metadatos

|                         |                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------|
| **Ticket**              | T3.1 (Jira `SLAC-7`) — Definir y publicar contratos JSON para endpoints de RF-ARB-07 |
| **Autor**               | Hare Zeiyiukuin Atehortua Rincon, único autor y responsable de T3.1. *El texto original del ticket dice "en conjunto con Deisy"; se corrige en Jira (Sección 11.4)* |
| **Revisión y aprobación** | Deisy Viviana Lara Sisa, revisora. Su aprobación cierra T3.1 (Sección 12.1)     |
| **Consultas puntuales** | David, Fredy y Silvana, solo en los puntos que afectan a sus tickets (Sección 12.1). Su aprobación no es un requisito para cerrar T3.1 |
| **Estado**              | **Aprobado** por la revisora el 12/12/2026 (Sección 12.1). Estado de cada sección en la tabla siguiente |
| **Fecha**               | 29/11/2026 (primera publicación en el PR #33). Revisión v0.5: 08/12/2026. Revisión v0.6: 12/12/2026 |
| **Ubicación**           | `docs/design/03_Contratos_JSON_RF-ARB-07.md` (PR #33) **[Decisión P11]** |
| **Código de referencia**| Rama `main`, contrastada en el commit `0fdef20` (fusión del PR #36). Incluye el walking skeleton (filtro global de excepciones, controladores base, proxy de Vite y `api.ts`), el esquema SQL de RF-ARB-07 (PR #30, ajustado por el PR #34) y `PgCardRepository` (PR #36). Este contrato no toma como fuente ningún código sin fusionar; el código de PR abiertos se cita solo como **[Estado del código]** (Sección 2.1). Las rutas de archivo usan la raíz `src/` actual; el renombrado a `app/` está pendiente de confirmación. |
| **Relación con el diseño y la implementación** | Según los tickets, T3.1 bloquea a T2.1, T3.2, T4.1 y T5.1. Este contrato se deriva de D1, D2 y RF-ARB-07. Donde precisa algo que D1 y D2 no definen, la diferencia, su propuesta y el documento que habría que actualizar están en la Sección 2.3: el contrato no modifica D1 ni D2 por sí solo. Si el código difiere del contrato, se corrige el código o se propone un cambio al contrato |

**Estado por sección**

| Sección | Estado | Definido para implementar | Abierto fuera del contrato |
|---|---|---|---|
| 0. Metadatos | Aprobada | Autoría, revisión, Jira `SLAC-7` y ubicación (P11) | — |
| 1. Alcance | Aprobada | Las dos operaciones del contrato; respuesta sin sesión y su mecanismo temporal (P8) | Contrato del evento en tiempo real (P9, seguimiento en la Sección 11.6) |
| 2. Fuentes y trazabilidad | Aprobada | Fuentes contrastadas con `main` (`0fdef20`), estado de los PR citados, diferencias con D1 y D2 y sus propuestas D-1 a D-5, aceptadas (Sección 2.3) | Trasladar las propuestas aceptadas a D1 y D2 (Sección 11.4) |
| 3. Convenciones generales | Aprobada | Prefijo `/api`, JSON, `camelCase`, identidad desde la sesión con el mecanismo temporal de tokens de desarrollo, valores de columna, `teamId` y `cardId` en la ruta de las dos operaciones (P2) | — |
| 4. Tipos | Aprobada | `Column`, `MoveCardRequest` (con la regla de `position`), `MoveCardResponse`, `CardNode.pendingChildrenCount` (P4), formato `ErrorResponse` (P5), códigos 400, 401 y 403 (P8 y P13) | — |
| 5. Estados | Aprobada | Columnas, subtareas pendientes, cuándo se aplica RN-12; categorías ABIERTO, BLOQUEADO y CERRADO (interpretación de los tickets, con `pendingChildrenCount` de P4) | Padre en `DONE` con pendientes (OQ-3) |
| 6. Consulta del árbol | Aprobada | Ruta (P2), lista plana (P3), campos de `CardNode`, cálculo de `pendingChildrenCount` por capas (P4), orden (P14), obligaciones del servidor sobre la respuesta, formato de error y códigos 400, 401 y 403 | OQ-10 |
| 7. Movimiento | Aprobada | `PATCH` y su ruta, petición y respuesta, `BLOCKED` con HTTP 200, RN-12, orden de evaluación, `CARD_NOT_FOUND` con HTTP 404 y sus dos formas de traducción, regla de `position` (validación de la API y `CHECK` de la base), convención de cierre, correspondencia con `MoveResult`, formato de error y códigos 400, 401 y 403 | Evento en tiempo real (P9); OQ-2, OQ-3 y OQ-4 (atomicidad: condición vigente, mecanismo pendiente) |
| 8. Catálogo de errores | Aprobada | Códigos de error con su formato `{ code, error }` (P5) y sus códigos HTTP (P8 y P13), orden en que se evalúan, respuestas sin `code` y reglas de interpretación del cliente | — |
| 9. Ejemplos completos | Aprobada | Casos de AC-ARB-07.1 a AC-ARB-07.4, movimiento fuera de `DONE`, árbol con subtareas de segundo nivel y errores 400, 401, 403 y 404 | — |
| 10. Correspondencia con el diseño | Aprobada | Implicaciones del contrato para cada frente, contrastadas con `main` (`0fdef20`); reparto de la lectura del árbol (P4) y de la identificación temporal (P8) | Atomicidad (OQ-4) |
| 11. Decisiones pendientes | Aprobada | Lista consolidada de lo pendiente y de lo cerrado; seguimiento del evento en tiempo real (11.6) | — |
| 12. Registro de aprobaciones y cambios | Aprobada | Aprobación de la revisora, historial de versiones y consultas puntuales | — |

*Aprobada: la revisora aprobó el documento el 12/12/2026 (Sección 12.1). La última columna recoge lo que sigue abierto fuera del contrato: preguntas de D2 (OQ), el evento en tiempo real (P9) y acciones en otros documentos. Nada de eso cambia las peticiones ni las respuestas definidas aquí.*

**Decisiones cerradas en esta versión**

| ID | Decisión | Sección |
|---|---|---|
| P1 | `BLOCKED` se responde con HTTP 200 y `{ "outcome": "BLOCKED", "pendingCount": n }`. Se descarta 409/422 | 7.6 |
| P6 y OQ-5 (en el alcance de este contrato) | Regla de `position`: entero de 1 a 2 147 483 647; el servidor guarda el valor recibido y no reacomoda otras tarjetas | 7.3 |
| — | El conteo del árbol se llama `pendingChildrenCount`; `pendingCount` queda solo en `MoveCardResponse` | 4.2 |
| — | Convención temporal para elegir `position` al cerrar una tarjeta | 7.4 |
| P2 (movimiento) | `PATCH /api/teams/{teamId}/cards/{cardId}/move`. El método lo confirmó el responsable de T3.2 | 7.1 |
| P10 | La revisora aprueba T3.1; los demás integrantes se consultan en los puntos que les afectan | 0, 12.1 |
| P4 | El repositorio lee las tarjetas del equipo, el servicio calcula `pendingChildrenCount` con `CompletionRule` y el controlador arma el JSON | 6.2, 10.1 |
| P5 | Todos los errores de negocio responden `{ "code": "...", "error": "..." }`; el cliente decide por `code` | 4.5, 8 |
| P8 | Sin identificación válida, HTTP 401 con `UNAUTHENTICATED`. Mecanismo temporal para este incremento: tokens de desarrollo en la cabecera `Authorization` | 3, 4.6, 7.2 |
| P13 | HTTP 400 para `INVALID_INPUT` y HTTP 403 para `ACCESS_DENIED` | 4.6, 8 |
| P2 (consulta del árbol) | `GET /api/teams/{teamId}/cards`, con `teamId` en la ruta | 6.1 |
| P3 | Respuesta del árbol: lista plana sin envoltorio, con todas las tarjetas del equipo | 6.2 |
| P14 | Orden de los nodos: `column` (`TO_DO`, `IN_PROGRESS`, `DONE`), luego `position`, luego `id` | 6.4 |
| P11 | Ubicación `docs/design/03_Contratos_JSON_RF-ARB-07.md` | 0 |

*Todas las decisiones de esta tabla quedan aprobadas con la aprobación del documento por la revisora (12/12/2026; Sección 12.1). Solo P9, el evento en tiempo real, queda como seguimiento fuera de este contrato (Sección 11.6).*

**Marcas usadas en este documento**

| Marca | Significado |
|---|---|
| *(sin marca)* | Respaldado por una fuente de diseño, requisito o ADR, citada en la Sección 2 |
| **[Ticket]** | Respaldado por el ticket T3.1. Es un texto de planificación que no está versionado en el repositorio |
| **[Código]** | Comportamiento comprobado leyendo el código integrado en `main` |
| **[Estado del código]** | Información sobre código **sin fusionar** de otros tickets. Es informativa: no es fuente del contrato ni indica que el código esté aprobado |
| **[Esperado]** | Comportamiento esperado de NestJS, Express, Vite o TypeScript que no se ha ejecutado en este proyecto |
| **[Decisión del contrato]** | Definido por este documento a partir de las fuentes, donde estas no lo fijan. Es vinculante para la implementación una vez aprobado el documento (Sección 12.1) |
| **[Propuesta Pn]** | Pendiente de aprobación (Sección 11) |
| **[Decisión Pn]** | Propuesta aprobada por la revisora y vinculante para la implementación (Sección 11.5) |
| **[Propuesta Pn]** (en esta versión) | Solo queda P9, el evento en tiempo real: es un seguimiento fuera de este contrato (Sección 11.6) |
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
| Contrato definitivo del evento en tiempo real "tarjeta movida" | **Sigue siendo un requisito funcional** del proyecto: paso 5 del flujo principal de RF-ARB-07 §4.3 ("muestra el cambio a los demás miembros") y RF-KAN-05, con el tiempo máximo que fija el requisito no funcional RNF-REN-02. El diseño lo recoge en la postcondición de D2 §3.1. No se define aquí porque es un aviso que envía el servidor por WebSocket, no una petición ni una respuesta HTTP, y faltan decisiones técnicas para fijar su formato. La propuesta inicial y su seguimiento están en la Sección 11.6 **[Propuesta P9]** |
| Mecanismo definitivo de sesión y autenticación (login) | Es una capacidad del Módulo Users (D2 A-2) y sigue pendiente de OQ-1. Este documento fija cómo responde la API cuando no hay identificación válida y el mecanismo **temporal** que se usa en este incremento (Sección 3) **[Decisión P8]** |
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
| `src/backend/sql/001_rf_arb_07.sql`: esquema de T1.1, fusionado con el PR #30 y ajustado por el PR #34 (`posicion integer NOT NULL DEFAULT 1 CHECK (posicion >= 1)`) | Código integrado |
| `src/backend/src/modules/dashboard/pg_card_repository.ts`: `PgCardRepository` de T1.2, fusionado con el PR #36 | Código integrado |
| `src/backend/src/db/db_service.ts`: acceso a la base con `query()` sobre un `Pool` | Código integrado |
| `docs/adr/0004_Convencion_Nomenclatura_Implementacion.md` (estado: **Propuesto**; actualizado con el PR #31) | Decisión de arquitectura no aprobada; se cita solo como coherente con la Sección 3 |
| `docs/requerimientos/srs/rf-kanban.md` (RF-KAN-05) y `docs/requerimientos/srs/rnf.md` (RNF-REN-02) | Requisito |

**Estado de los PR citados** (consultado en GitHub; `main` = `0fdef20`):

| PR | Ticket | Contenido relevante | Estado | Cómo se cita |
|---|---|---|---|---|
| #30 | T1.1 (`SLAC-3`) | Esquema `001_rf_arb_07.sql` | Fusionado | **[Código]** |
| #34 | T1.1 (`SLAC-3`) | `posicion` con `DEFAULT 1` y `CHECK (posicion >= 1)` | Fusionado | **[Código]** |
| #31 | `SLAC-13` | ADR 0004: entidades en `PascalCase` singular y tablas en `snake_case` plural | Fusionado; el ADR sigue en estado Propuesto | Decisión no aprobada |
| #36 | T1.2 (`SLAC-4`) | `PgCardRepository`: `findById`, `findDirectSubtasks`, `updateColumn` y traducción de columnas | Fusionado | **[Código]** |
| #27 | T2.1 (`SLAC-5`), rama `feat/SLAC-5-t2.1-completion-rule`, `012637c` | `CardMoveService`, `CompletionRule`, `card_model.ts`, `card_repository.ts`, `NotFoundError` y su traducción a 404 en el filtro | **Abierto, sin fusionar** | **[Estado del código]** |
| #35 | T3.2 (`SLAC-9`), rama `feat/SLAC-9-t3.2-board-controller`, `ff67e14` | `BoardController` con `@Patch('move')`, construido sobre un servicio de prueba | **Abierto, sin fusionar** | **[Estado del código]** |
| #33 | T3.1 (`SLAC-7`) | Este documento, en una versión anterior | Abierto | — |

*`pg_card_repository.ts` importa `./card_model` y `./card_repository`, que en `main` no existen: llegan con el PR #27. Por eso se espera que `main` no compile hasta que se integre ese PR **[Esperado]**; no se ha ejecutado la compilación. El contrato cita de `PgCardRepository` solo lo que se lee en el archivo.*

**No son fuente de este contrato:** `docs/diagramas/04-secuencia-cierre-padre.mmd` y las menciones de HTTP 400/422 o de `ValidationError` para RN-12 en los tickets T2.1 y T3.1. Están desactualizadas respecto a D1 y D2 (Sección 7.6).

### 2.2 Trazabilidad de las reglas

| Regla del contrato | Fuente | Tipo |
|---|---|---|
| Parámetros de la operación de movimiento | D2 §3.1 (Input); D1 §3.2 | Diseño |
| `userId` se toma de la sesión y se descarta si viene del cliente | D2 A-2; D2 §3.1 (Input) | Diseño |
| La sesión ya está verificada cuando una operación llega al servidor | D2 A-2 | Diseño |
| `teamId` se envía en cada solicitud y toda consulta filtra por equipo | D2 §1, decisión de interacción; D2 §3.4 | Diseño |
| Movimiento con `PATCH`, y `teamId` y `cardId` en su ruta | Sección 2.3 (D-4). Método confirmado por el responsable de T3.2 | **[Decisión del contrato]** |
| Ruta de la consulta del árbol, con `teamId` en la ruta | Sección 2.3 (D-1 y D-4) | **[Decisión P2]** |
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
| `titulo` no admite nulos; `posicion` es `integer`, con `DEFAULT 1` y `CHECK (posicion >= 1)` | `001_rf_arb_07.sql` en `main`, L82 y L86–87 (PR #30 y PR #34) | **[Código]** |
| Traducción entre `Column` y los valores de la base | `pg_card_repository.ts` en `main`, L26–38 (`columnToDb` y `dbToColumn`; PR #36) | **[Código]** |
| `padre_id` apunta a una tarjeta existente o es nulo; al borrar el padre queda nulo; una tarjeta no es su propio padre | `001_rf_arb_07.sql` en `main`, L80 (clave foránea con `ON DELETE SET NULL`) y L93 (`ck_tarjetas_padre_distinto`) | **[Código]** |
| Padre del mismo equipo (RN-06) y ausencia de ciclos (RN-11) | D2 §2.4: se hacen cumplir en la lógica del Módulo Dashboard, no en la base; la clave foránea compuesta para RN-06 es una propuesta (OQ-10) | Diseño |
| La lectura de las subtareas y el guardado forman una sola operación atómica | D2 §3.1, invariante I-3; RF-ARB-07 §2, Risk 2; ADR 0003 | Diseño y requisito |

### 2.3 Diferencias con D1 y D2 y propuestas

D1 y D2 definen la operación de movimiento como clases y operaciones independientes del lenguaje (D1 §3.2: "Las firmas son independientes del lenguaje") y no la vinculan a HTTP. Este contrato necesita hacerlo y, además, cubrir la consulta del árbol que pide el ticket T3.1. Cada diferencia se documenta con una propuesta concreta.

**Cómo se aplican.** Si la revisora acepta una propuesta, rige en este contrato y debe trasladarse al documento indicado en la última columna, para que el diseño y el contrato coincidan. Hasta entonces, D1 y D2 no cambian y la diferencia queda registrada aquí. Este contrato no reemplaza a D1 ni a D2.

| ID | Tema | Qué dicen D1 y D2 | Propuesta del contrato | Secciones | Documento a actualizar si se acepta |
|---|---|---|---|---|---|
| D-1 | Lectura del árbol | No existe ninguna operación de lectura del árbol | `GET` con una lista plana de `CardNode` | 4.2, 6 | D2 §3 (contrato de la nueva operación); D1 §3.2: la operación de lectura del repositorio y el tipo de fila del árbol que añade P4 (Sección 10.1) |
| D-2 | `position` | Es un `Integer` "dentro de la columna"; sus valores válidos y el reacomodo están abiertos (OQ-5) | Entero de 1 a 2 147 483 647, sin reacomodo, con orden determinista y convención de cierre | 6.4, 7.3, 7.4 | D2 §5 (cerrar OQ-5); D2 §3.1 (Input) y §3.7 |
| D-3 | Código HTTP de `BLOCKED` | `BLOCKED` es un resultado, no un fallo, pero no tiene código HTTP | HTTP 200 con `outcome` y `pendingCount` | 4.4, 7.6 | D2 §3.1 (Output); diagrama 04; tickets T2.1 y T3.1 |
| D-4 | Rutas y métodos | No hay rutas ni métodos HTTP | `GET /api/teams/{teamId}/cards` y `PATCH /api/teams/{teamId}/cards/{cardId}/move` | 3, 6.1, 7.1 | D2 §3.1 y la nueva operación de D-1 |
| D-5 | Otros vínculos con HTTP | D2 define los fallos `INVALID_INPUT`, `ACCESS_DENIED` y `CARD_NOT_FOUND` sin código HTTP ni cuerpo, y no define el caso sin sesión | 400, 403 y 404; 401 sin sesión; formato `{ code, error }` | 4.5, 4.6, 8 | D2 §3.1 (Failure outcomes): códigos HTTP y cuerpo. Cerrada con P5, P8 y P13 (Sección 11.5) |

#### D-1. Lectura del árbol

| Aspecto | Contenido |
|---|---|
| Qué establecen D1 y D2 | `CardRepository` ofrece `findById`, `findDirectSubtasks` y `updateColumn` (D1 §3.2). `Card` solo tiene `id`, `teamId`, `column` y `position`, y omite el título a propósito (D1 §3.2). Las siete operaciones de D2 §3 sirven al movimiento. D2 §2.2 acepta que obtener todo el árbol "pedirá consultas recursivas" |
| Qué falta | El ticket T3.1 pide consultar el árbol, y T4.1 tiene que mostrar la jerarquía. No hay operación, estructura de respuesta ni datos de título y padre en `Card` |
| Propuesta | `GET /api/teams/{teamId}/cards` responde HTTP 200 con una lista de `CardNode` (`id`, `parentId`, `title`, `column`, `position`, `pendingChildrenCount`): todas las tarjetas del equipo, sin anidar, en el orden de la Sección 6.4 y con los errores de la Sección 6.7. El reparto entre capas para calcular `pendingChildrenCount` es P4 (Sección 10.1) |
| Justificación | **Lista plana frente a árbol anidado.** (1) Coincide con cómo se guarda la jerarquía (`padre_id`) y se obtiene con una sola consulta filtrada por equipo, sin la recursión que D2 §2.2 identifica como costo. (2) El tipo `CardNode` no es recursivo, lo que simplifica `api.ts`. (3) Tras un movimiento, el cliente localiza un nodo por `id` en lugar de recorrer niveles. (4) La misma lista trae `column` y `position`, así que también sirve para una vista por columnas. El árbol anidado ahorra la reconstrucción en el cliente, pero esa reconstrucción es una sola pasada lineal (Sección 6.5), mientras que anidar obliga al servidor a construir la recursión y a cliente y servidor a manejar un tipo recursivo |
| Impacto | **Frontend:** tipo `CardNode` y reconstrucción del árbol (Sección 6.5). **Backend:** una ruta nueva en el controlador, una lectura del repositorio que hoy no existe y un cálculo en el servicio, según P4 (Sección 10.1). **Persistencia:** consulta por `equipo_id` con `titulo`, `padre_id`, `columna` y `posicion`, con el orden de columnas explícito (Sección 6.4) |
| Documento a actualizar | D2 §3: contrato de la operación de lectura. D1 §3.2: la operación de lectura del repositorio y el tipo de fila del árbol que añade P4 |

#### D-2. `position`

| Aspecto | Contenido |
|---|---|
| Qué establecen D1 y D2 | `position : Integer`, "posición dentro de la columna" (D2 §3.1, Input). `updateColumn` guarda la columna y la posición de una sola tarjeta (D2 §3.7) y la invariante I-2 dice que nada más cambia (D2 §3.1). Qué valores son válidos y cómo se reacomodan las demás tarjetas es OQ-5. El modelo entidad-relación declara `int posicion`. Los ejemplos de D2 usan `position = 1` |
| Qué falta | Rango válido, tratamiento de posiciones repetidas, orden entre tarjetas de distintas columnas y una regla para que el cliente elija la posición al cerrar |
| Propuesta | Regla de la Sección 7.3: entero de 1 a 2 147 483 647; el servidor guarda el valor recibido y no reacomoda otras tarjetas; las posiciones repetidas son válidas; un valor inválido es `INVALID_INPUT` antes de comprobar la membresía. Orden de lectura de la Sección 6.4 (columna, posición, `id`). Convención de cierre de la Sección 7.4 (1 + la mayor posición de la columna destino) |
| Justificación | **Enteros positivos:** coinciden con el `Integer` de D2 y el `integer` del esquema; el mínimo 1 es el que usan los ejemplos de D2; el máximo es el límite de `integer` en PostgreSQL, de modo que un valor mayor se rechaza como `INVALID_INPUT` y no como un error de la base (500). **Sin reacomodo:** respeta la invariante I-2, porque solo cambia la tarjeta movida, y no amplía la operación atómica de OQ-4 a toda la columna. **Repeticiones:** son la consecuencia de no reacomodar; la Sección 6.4 las ordena por `id`, así que el orden sigue siendo estable. **Alternativas descartadas:** reacomodar las demás tarjetas, porque modifica varias filas y contradice una lectura estricta de I-2; posiciones decimales, porque D2 define un `Integer` |
| Impacto | **Persistencia:** sin restricción `UNIQUE` sobre la posición dentro de una columna; el mínimo 1 ya lo protege el `CHECK (posicion >= 1)` de `main`. **Backend:** validación en el controlador (Sección 7.2, paso 2), que sigue siendo necesaria aunque exista el `CHECK` (Sección 7.3); el servicio guarda el valor tal cual. **Frontend:** convención de la Sección 7.4 |
| Estado del código | `main` define `posicion integer NOT NULL DEFAULT 1 CHECK (posicion >= 1)`, sin `UNIQUE` (`001_rf_arb_07.sql`, L86–87; PR #34, fusionado) **[Código]**: la base rechaza 0 y los negativos, y admite posiciones repetidas, como exige este contrato. `PgCardRepository.updateColumn` guarda la posición recibida en una sola fila y no reacomoda otras tarjetas (`pg_card_repository.ts`, L86–91) **[Código]**. El borrador de T3.2 valida el rango de 1 a 2 147 483 647 en el controlador (PR #35, abierto) **[Estado del código]** |
| Documento a actualizar | D2 §5: cerrar OQ-5. D2 §3.1 (Input) y §3.7: rango y ausencia de reacomodo |

#### D-3. Código HTTP de `BLOCKED`

| Aspecto | Contenido |
|---|---|
| Qué establecen D1 y D2 | `BLOCKED` es uno de los dos resultados de `MoveResult` y no un fallo (D1 §3.2, nota; D1 §3.3; D2 §3, convenciones; D2 §3.1, Output). Las firmas son independientes del lenguaje, así que D1 y D2 no fijan un código HTTP |
| Qué falta o contradice | El ticket T3.1 pide "400/422" para la regla de negocio, el ticket T2.1 pide lanzar `ValidationError` y el diagrama 04 responde `409` (Sección 7.6) |
| Propuesta | HTTP 200 con `{ "outcome": "BLOCKED", "pendingCount": n }`, el mismo código y tipo de cuerpo que `MOVED` (Sección 7.6) |
| Justificación | El código HTTP describe cómo se procesó la petición. Con `BLOCKED`, la petición era válida, el usuario es miembro, la tarjeta existe y el servidor evaluó la regla: el procesamiento fue correcto y el resultado de negocio va en el cuerpo, igual que con `MOVED`. Los 4xx quedan para errores que el cliente debe corregir. Los escenarios AC-ARB-07.1 y AC-ARB-07.3 son situaciones normales del tablero, y con 200 el cliente las lee del mismo tipo de respuesta que `MOVED`, sin procesar un error. Además, `MoveResult` conserva sus dos resultados, como pide D1 §4 |
| Alternativa que puede pedir la revisora | `409 Conflict` con `{ "code": "CARD_BLOCKED", "error": "...", "pendingCount": n }`. Es defendible, porque el estado de la tarjeta impide la acción. Consecuencias: `outcome` solo podría valer `MOVED`, `BLOCKED` pasaría al catálogo de errores, el controlador convertiría `MoveResult.blocked(n)` en una respuesta de error y `api.ts` leería `pendingCount` en la rama de error. No se recomienda 422, porque la petición no es inválida: el mismo cuerpo puede dar `MOVED` cuando las subtareas terminan |
| Impacto | **Backend:** el controlador responde 200 en los dos resultados. **Frontend:** `api.ts` lee `outcome` aunque `response.ok` sea verdadero (Sección 8.3). **Pruebas:** Postman y las evidencias esperan 200 |
| Documento a actualizar | D2 §3.1 (Output): indicar HTTP 200. Diagrama 04: su actualización corresponde a T4.2. Tickets T2.1 y T3.1 (Sección 11.4) |

#### D-4. Rutas y métodos

| Aspecto | Contenido |
|---|---|
| Qué establecen D1 y D2 | Nombres y parámetros de las operaciones (`requestMoveCard(teamId, cardId, targetColumn, position, userId)`), sin rutas ni métodos. D2 §1 exige que el cliente envíe `teamId` en cada solicitud, sin decir dónde |
| Qué falta | La ruta, el método y la ubicación de cada parámetro |
| Propuesta | `GET /api/teams/{teamId}/cards` **[Decisión P2]** y `PATCH /api/teams/{teamId}/cards/{cardId}/move` **[Decisión del contrato]**, con `targetColumn` y `position` en el cuerpo |
| Justificación | **Prefijo `/api`:** el proxy de Vite solo reenvía esas rutas, y el skeleton usa `@Controller('api/items')` **[Código]**. **`teamId` en la ruta:** el `GET` no tiene cuerpo, y en las dos operaciones la comprobación de membresía lee el equipo del mismo sitio. La ruta anidada expresa que las tarjetas pertenecen a un equipo (D2 §2.3). **`PATCH`:** modifica parcialmente una tarjeta que ya existe, en su columna y su posición; lo confirmó el responsable de T3.2. **Subrecurso `/move`:** la operación aplica una regla de negocio y puede no modificar nada (`BLOCKED`), así que se nombra como acción y no como una edición genérica de la tarjeta. Así queda libre `PATCH /api/teams/{teamId}/cards/{cardId}` para editar otros campos en el futuro. **Alternativa:** `PATCH /api/teams/{teamId}/cards/{cardId}` con el mismo cuerpo |
| Coherencia con el backend | En NestJS, las dos operaciones pueden vivir en un controlador con el prefijo común `api/teams/:teamId/cards`, usando `@Get()` y `@Patch(':cardId/move')`. **[Estado del código]** El borrador de T3.2 (PR #35) declara `@Controller('api/teams/:teamId/cards/:cardId')` con `@Patch('move')`: su ruta coincide con este contrato. Para añadir el `GET` al mismo controlador habría que pasar al prefijo común |
| Impacto | **Backend:** rutas del controlador. **Frontend:** URLs de `api.ts`. **Persistencia:** ninguno |
| Documento a actualizar | D2 §3.1: vínculo HTTP de `requestMoveCard`. D2 §3: la operación de lectura de D-1 |

---

## 3. Convenciones generales

| Aspecto | Regla | Respaldo |
|---|---|---|
| Prefijo de rutas | Las rutas de este contrato empiezan por `/api`. No es una regla de diseño: es la convención del código actual y una restricción técnica, porque el proxy de Vite solo reenvía al backend las rutas `/api`. El skeleton no la aplica a todas sus rutas: `health/db` no la lleva | **[Código]** |
| Formato | Peticiones y respuestas en JSON (`Content-Type: application/json`) | **[Código]** (`api.ts`) |
| Nombres de propiedades | `camelCase` | **[Código]** (`item_model.ts`: `createdAt`). Coincide con el ADR 0004, que está en estado Propuesto (`targetColumn`, `pendingCount`, `cardId` como ejemplos) |
| Identificadores | Cadenas. Se entiende por "mal formado" un valor que no es un UUID: es la lectura de D2 A-6, que los define como `uuid` en la base. Un identificador ausente o mal formado produce `INVALID_INPUT` (D2 §3.1, fallos) | Diseño, con la interpretación indicada |
| Fechas | ISO 8601, si alguna respuesta las incluye. Ninguna respuesta de este contrato las incluye | **[Código]** (`item_model.ts`) |
| Identidad del solicitante | La obtiene el servidor a partir de la sesión. Ninguna petición incluye `userId`; si un cliente lo envía, el servidor lo ignora | D2 A-2; D2 §3.1 |
| Identificación temporal en este incremento | Mientras no exista el login del Módulo Users (OQ-1), toda petición se identifica con la cabecera `Authorization: Bearer <token>`. El servidor tiene en su configuración (`.env`, variable `DEV_AUTH_TOKENS`) la correspondencia entre cada token de desarrollo y el `userId` de un usuario de prueba. Sin cabecera, o con un token que no está en esa lista, responde 401 `UNAUTHENTICATED`. Con un token válido, el `userId` asociado actúa como el de la sesión. Reglas: (1) los tokens solo viven en el `.env`, nunca en el código ni en el repositorio; (2) si `DEV_AUTH_TOKENS` no está definida, el servidor no acepta ningún token, de modo que el mecanismo no funciona fuera del entorno de desarrollo; (3) el cliente no elige su identidad: presenta una credencial que solo el servidor valida; (4) cuando exista el login, se sustituye este mecanismo sin cambiar la cabecera ni las respuestas | **[Decisión P8]** |
| Equipo | Cada operación recibe `teamId`, y toda lectura y escritura filtra por él | D2 §1 |
| Ubicación de `teamId` y `cardId` | En la ruta. Movimiento: **[Decisión del contrato]**. Consulta del árbol: **[Decisión P2]** | Sección 2.3 (D-4) |
| Columnas | El cliente solo envía y recibe los valores de la Sección 4.1 (`TO_DO`, `IN_PROGRESS`, `DONE`). Los valores de la base (`por_hacer`, `en_progreso`, `hecho`) son internos del servidor y nunca aparecen en una petición ni en una respuesta. Un valor de la base enviado por el cliente, por ejemplo `"hecho"`, es `INVALID_INPUT` | La regla: D2 §3, convenciones. La traducción ya está implementada en el servidor: `columnToDb` y `dbToColumn` en `pg_card_repository.ts`, L26–38 **[Código]**. El comentario del esquema (`001_rf_arb_07.sql`, L71–73) también ubica esa traducción en `PgCardRepository` |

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
| `title` | string | Sí | Título de la tarjeta | `Tarjeta.titulo` |
| `column` | `Column` | Sí | Columna actual | `Tarjeta.columna` |
| `position` | integer ≥ 1 | Sí | Posición dentro de su columna. El cliente la necesita para armar una petición de movimiento válida (Secciones 4.3 y 7.4). Puede repetirse entre tarjetas de una misma columna (Sección 7.3) | `Tarjeta.posicion`; D2 §3.1. El mínimo 1 lo garantiza la base: `CHECK (posicion >= 1)` **[Código]** |
| `pendingChildrenCount` | integer ≥ 0 | Sí | Número de subtareas **directas** de esta tarjeta que no están en `DONE` en el momento de la lectura. **No incluye** subtareas de niveles inferiores. Se calcula en el servidor y se informa con su valor real **también cuando la tarjeta está en `DONE`** (Sección 5.5) **[Decisión P4]** | Calculado (D2 §2.1) |

*`teamId` no se incluye en cada nodo porque identifica al equipo de toda la consulta.*

*`title` es obligatorio porque el esquema de T1.1 en `main` define `titulo varchar(200) NOT NULL` **[Código]**. El modelo entidad-relación no lo declaraba de forma explícita.*

*`pendingChildrenCount` cuenta **solo los hijos directos** que no están en `DONE`. Una nieta o cualquier descendiente de un nivel inferior no se suma, aunque esté pendiente. Es la misma definición de "subtarea pendiente" que aplica RN-12 (RF-ARB-07 §2; Sección 5.2).*

*Estado del código: en `main` no existe ninguna lectura del árbol ni ningún cálculo de `pendingChildrenCount`. `PgCardRepository` (PR #36) solo lee `id`, `equipo_id`, `columna` y `posicion` (`CardRow`, L42–47), y ninguna de sus tres operaciones devuelve todas las tarjetas de un equipo ni su título o su padre **[Código]**. Según P4, el repositorio lee las tarjetas, el servicio calcula el conteo reutilizando `CompletionRule` y el controlador arma este JSON (Sección 10.1).*

*`pendingChildrenCount` es **informativo**: describe el estado en el momento de la lectura. La decisión de RN-12 la toma el servidor cuando recibe el movimiento (ADR 0003), y el valor puede haber cambiado entre la lectura y el intento de cierre.*

*Nombre del campo **[Decisión del contrato]**: se llama `pendingChildrenCount`, y no `pendingCount`, porque mide algo distinto de `MoveCardResponse.pendingCount` (Sección 4.4). Así cada tipo del cliente (`frontend/src/api.ts`) tiene un campo con un único significado. Se usa "pending" y no "open" porque "subtarea pendiente" es el término de RF-ARB-07 §2 y porque ABIERTO es una de las categorías de la Sección 5.4, con otro significado.*

*La forma de la respuesta del árbol (lista de nodos, orden y garantías sobre `parentId`) se define en la Sección 6 **[Decisión P3]**.*

### 4.3 `MoveCardRequest` — cuerpo de la petición de movimiento

| Propiedad | Tipo | Obligatoria | Regla |
|---|---|---|---|
| `targetColumn` | `Column` | Sí | Uno de los valores de la Sección 4.1. Cerrar una tarjeta es enviar `"DONE"` |
| `position` | integer | Sí | Obligatoria porque la operación la exige (D2 §3.1, Input; D1 §3.2). Entero de 1 a 2 147 483 647 **[Decisión del contrato]**. La API lo valida aunque la base también rechace los valores menores que 1. Regla completa en la Sección 7.3 |

*La petición no incluye `userId` (sale de la sesión, D2 A-2) ni `teamId` ni `cardId` (van en la ruta, Sección 7.1). Este contrato no define otras propiedades.*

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

*Formato **[Decisión P5]**.*

> **Diferencia con el walking skeleton.** En `src/frontend/src/api.ts`, la propiedad `error` se muestra directamente al usuario (comentario: "La API manda `{ error }` en los 400; se muestra tal cual al usuario") **[Código]**. En este contrato, `error` es una descripción **técnica** y **no** debe mostrarse al usuario. El texto visible lo redacta la interfaz a partir de `code` (RNF-USA-04; ticket T5.1). Se conserva el nombre `error` porque coincide con los cuerpos que ya produce el filtro global.

**Qué produce hoy el servidor.** El filtro global, `app_exception_filter.ts` **[Código]**, **no garantiza** el formato `{ code, error }`:

| Lo que llega al filtro | Respuesta | Dónde |
|---|---|---|
| `ValidationError` | 400 con `{ "error": "<mensaje>" }`, **sin `code`** | `main` **[Código]** |
| `NotFoundError` (error de dominio nuevo) | 404 con `{ "error": "<mensaje>" }`, **sin `code`**. El servicio de T2.1 lo lanza con el mensaje `"La tarjeta no existe"` | PR #27, abierto **[Estado del código]** |
| `HttpException` | Su propio código HTTP y su cuerpo **sin cambios**. Si el cuerpo es una cadena, lo envuelve como `{ "error": "<cadena>" }` | `main` **[Código]** |
| Cualquier otro error, incluido un error de PostgreSQL | 500 con `{ "error": "Error interno del servidor" }`. El detalle solo va al registro del servidor | `main` **[Código]** |

*Esta tabla describe el filtro tal como está en `main`, más el cambio que propone el PR #27. Con él, un error que no sea `HttpException` ni `ValidationError` llega como 500. Eso no implica que el servicio de dominio deba lanzar excepciones HTTP: el servicio no conoce HTTP (D1 §4), y la traducción corresponde a la capa HTTP, ya sea el filtro global o el controlador. Las dos formas válidas para `CARD_NOT_FOUND` están en la Sección 7.6; este documento no asigna quién las implementa.*

**Cambios obligatorios en la implementación.** El formato `{ code, error }` es una decisión aprobada (P5). Ninguna implementación disponible lo produce todavía, así que estas diferencias **deben corregirse**:

| Fallo | Contrato | Implementación disponible | Qué falta |
|---|---|---|---|
| `INVALID_INPUT` | 400 `{ "code": "INVALID_INPUT", "error": "..." }` | `ValidationError` → 400 `{ error }` (`main`). El borrador de T3.2 la usa para la columna, la posición y los identificadores (PR #35, abierto) | Añadir `code` |
| `CARD_NOT_FOUND` | 404 `{ "code": "CARD_NOT_FOUND", "error": "..." }` | `NotFoundError` → 404 `{ error }` (PR #27, abierto) | El código HTTP coincide; añadir `code` |
| `ACCESS_DENIED` | 403 `{ "code": "ACCESS_DENIED", "error": "..." }` | Ninguna. En el PR #35 la comprobación de membresía figura como pendiente | Implementar (Sección 10.3) |
| `UNAUTHENTICATED` | 401 `{ "code": "UNAUTHENTICATED", "error": "..." }` | Ninguna. `main` no tiene sesión ni autenticación | Implementar el mecanismo temporal de la Sección 3 |

*Cómo añadir `code`: el contrato exige la respuesta, no el mecanismo. Lo recomendable es que los errores de dominio lleven su código (por ejemplo, `ValidationError` con `INVALID_INPUT` y `NotFoundError` con `CARD_NOT_FOUND`) y que el filtro global, que es el único punto donde los errores se convierten en respuestas HTTP, responda `{ code, error }`. El filtro está en `common/` y lo comparten todos los módulos, así que el cambio debe hacerlo **una sola persona** para que todos los errores salgan con el mismo formato (Sección 11.4).*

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
| `INVALID_INPUT` | 400 | El fallo: D2 §3.1. El código HTTP: convención del código actual (`ValidationError` → 400) **[Código]**; ninguna fuente de diseño lo fija **[Decisión P13]** |
| `UNAUTHENTICATED` | 401 | **[Decisión P8]**. Ver la nota siguiente |
| `ACCESS_DENIED` | 403 | El fallo: D2 §3.1. El código HTTP no lo fija ninguna fuente **[Decisión P13]** |
| `CARD_NOT_FOUND` | 404 | El fallo: D2 §3.1. El código HTTP: ticket T3.1 **[Ticket]** |

*Sobre `UNAUTHENTICATED`: no es un fallo de las operaciones de D2. D2 A-2 supone que, cuando una operación llega al servidor, la sesión ya fue verificada y se conoce el `userId`, y deja esa verificación como capacidad del Módulo Users. La ausencia de sesión ocurre **antes** de la operación y **no equivale** al ejemplo "`userId` ausente → `INVALID_INPUT`" de D2 §3.1, que describe un parámetro interno de `requestMoveCard`, no una petición del cliente. El contrato la responde con 401 y `UNAUTHENTICATED` **[Decisión P8]**. En este incremento, "sin sesión" significa "sin un token de desarrollo válido en la cabecera `Authorization`" (Sección 3). El login definitivo sigue pendiente de OQ-1 y no cambiará esta respuesta.*

*Por qué 400 y 403 **[Decisión P13]**: 400 agrupa toda entrada inválida, incluido el JSON mal formado que NestJS ya responde con 400; usar 422 obligaría al cliente a tratar dos códigos para casos casi iguales. 403 significa que hay usuario identificado pero sin permiso sobre el equipo. No se usa 404 para ocultar el equipo porque el contrato ya responde 403 tanto si el equipo no existe como si el usuario no es miembro (D2 §3.3): nadie puede averiguar qué equipos existen, y 404 queda solo para `CARD_NOT_FOUND`.*

*Estado del código: `main` no implementa la identificación ni la comprobación de membresía **[Código]**, y los PR #27 y #35 tampoco: el servicio de T2.1 supone que la membresía ya se comprobó y el controlador de T3.2 la deja como pendiente **[Estado del código]**. El reparto para implementarlas está en la Sección 10.3.*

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

- **Solo se puede calcular si el árbol trae `pendingChildrenCount` [Decisión P4].** Sin ese campo, el contrato solo permite distinguir CERRADO de no cerrado.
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
- En la siguiente lectura del árbol, su `pendingChildrenCount` se informa con el valor real, por ejemplo `1` **[Decisión P4]**.

Este contrato **no** define ninguna política para resolver la inconsistencia: ni impedir la reapertura, ni mover al padre, ni marcarlo de otra forma. Esa decisión corresponde a OQ-3.

---

## 6. Consulta del árbol de tarjetas

### 6.1 Operación

| Elemento | Especificación | Respaldo |
|---|---|---|
| Método y ruta | `GET /api/teams/{teamId}/cards` | **[Decisión P2]** |
| Parámetro de ruta | `teamId` (string, UUID): equipo cuyo árbol se consulta | D2 §1, decisión de interacción. Su ubicación en la ruta: **[Decisión P2]** |
| Cuerpo de la petición | Ninguno | — |
| Parámetros de consulta | Ninguno. Este contrato no define filtros ni paginación | — |
| Identidad | Se toma de la sesión; la petición no incluye `userId` | D2 A-2 |

*Ninguna fuente de diseño define esta operación: D2 §3 solo documenta el movimiento. Lo que la exige es el ticket T3.1 ("consultar el árbol de proyecto") **[Ticket]**.*

### 6.2 Respuesta correcta

**HTTP 200** con una lista de `CardNode` (Sección 4.2):

- Contiene **todas** las tarjetas del equipo `teamId`: las raíces y las subtareas de cualquier nivel **[Decisión P3]**.
- La jerarquía se expresa con `parentId`, no anidando unos nodos dentro de otros **[Decisión P3]**.
- La respuesta es la lista misma, sin un objeto que la envuelva. Así lo hace hoy el skeleton en `GET /api/items` **[Código]** (`item_controller.ts`, `list()`). Esta elección forma parte de **[Decisión P3]**.
- Si el equipo no tiene tarjetas, la respuesta es `[]`.

**`pendingChildrenCount` en cada nodo [Decisión P4]:**

- Es el número de subtareas **directas** de ese nodo, es decir, los nodos cuyo `parentId` es su `id`, que tienen `column` distinto de `DONE`.
- **No incluye** subtareas de niveles inferiores: una nieta pendiente no aumenta el `pendingChildrenCount` de su abuela.
- Es la misma definición de "subtarea pendiente" que usa RN-12 (RF-ARB-07 §2; Sección 5.2) y la que evalúa el servidor al mover a `DONE` (Sección 7.5).
- Se calcula en el momento de la lectura, también para los nodos en `DONE` (Sección 5.5).
- **No es** el `pendingCount` de `MoveCardResponse` (Sección 4.4): mide otra cosa y por eso tiene otro nombre. Ver la comparación en la Sección 7.6.

### 6.3 Condiciones de la respuesta

Estas condiciones son **obligaciones del servidor** según el contrato. La última columna indica qué parte garantiza la base de datos por sí sola y qué parte depende de reglas de negocio que debe aplicar el código. Si una condición no se cumple, es un defecto del servidor o de los datos. Este contrato no define cómo debe reaccionar el cliente en ese caso.

| Condición | Respaldo | Qué la sostiene hoy |
|---|---|---|
| Todas las tarjetas pertenecen al equipo `teamId` | D2 §1, decisión de interacción; D2 §3.1, invariante I-4 | La consulta que filtre por `equipo_id`, que todavía no existe (Sección 10.1). El índice `ix_tarjetas_equipo_id` la soporta (`001_rf_arb_07.sql`, L102) **[Código]** |
| Todo `parentId` distinto de `null` es el `id` de una tarjeta existente | Modelo entidad-relación (`Tarjeta.padre_id`) | **La base:** clave foránea de `padre_id` con `ON DELETE SET NULL` (`001_rf_arb_07.sql`, L80). Al eliminar un padre, sus hijas quedan como raíces y no apuntan a una tarjeta borrada **[Código]** |
| Ningún nodo es su propio padre | RN-11 | **La base:** `ck_tarjetas_padre_distinto` (`001_rf_arb_07.sql`, L93) **[Código]** |
| Todo `parentId` distinto de `null` es el `id` de otro nodo **de la misma respuesta** | Las subtareas son del mismo equipo que su padre (RN-06) y la respuesta incluye todas las tarjetas del equipo **[Decisión P3]** | **Una regla de negocio, no la base.** La clave foránea no comprueba que el padre sea del mismo equipo. D2 §2.4 asigna RN-06 a la lógica del Módulo Dashboard, y la clave foránea compuesta que lo reforzaría es una propuesta sin aprobar (OQ-10) |
| No hay ciclos: siguiendo `parentId` desde cualquier nodo se llega a una raíz | RN-11; D1 §3.2 (una tarjeta tiene como máximo un padre) | **Una regla de negocio, no la base.** El `CHECK` solo impide el ciclo de longitud 1; el propio esquema aclara que los ciclos más largos (A → B → A) son lógica de servicio (`001_rf_arb_07.sql`, L90–92). D2 §2.4 asigna RN-11 al Módulo Dashboard, al cambiar el padre (CU-21) |
| El `pendingChildrenCount` de cada nodo es igual al número de nodos de la misma respuesta cuyo `parentId` es su `id` y cuyo `column` no es `DONE`. Solo cuenta las subtareas directas, no las de niveles inferiores | La definición: RF-ARB-07 §2; D2 §3.5 ("sin nietas"). Que el campo exista y se calcule en el servidor: **[Decisión P4]**. Que coincida con los nodos de la respuesta se deduce de la fila sobre RN-06 y de que la respuesta incluye todas las tarjetas del equipo **[Decisión P3]** | Sin implementar (Sección 4.2) |
| `pendingChildrenCount` se calcula en el momento de la lectura, también para las tarjetas en `DONE` | **[Decisión P4]**; Secciones 4.2 y 5.5 | Sin implementar |

**Estado de RN-06 y RN-11 en el código.** En `main` no hay ninguna operación que cree tarjetas o cambie su padre, y por lo tanto tampoco hay código que aplique RN-06 o RN-11 al escribir **[Código]**. Mientras no exista, las dos condiciones marcadas como "regla de negocio" no están garantizadas por ninguna pieza implementada: dependen de que todas las rutas de escritura que se añadan las apliquen, y de que los datos de prueba cargados directamente en la base las respeten.

*Consecuencia para RN-12: `PgCardRepository.findDirectSubtasks` filtra solo por `padre_id`, no por equipo (`pg_card_repository.ts`, L76–82) **[Código]**. Es coherente con D2 §3.5, porque se invoca después de que `findById` confirmó la tarjeta en el equipo. Pero si RN-06 no se cumpliera, una subtarea de otro equipo contaría como pendiente al cerrar el padre. Respetar RN-06 sostiene tanto esta respuesta como RN-12.*

### 6.4 Orden de los nodos **[Decisión P14]**

La respuesta tiene un orden determinista, definido por tres claves:

1. `column`, en el orden fijo `TO_DO`, `IN_PROGRESS`, `DONE`.
2. `position`, de menor a mayor.
3. `id`, como desempate. Como el servidor no reacomoda posiciones (Sección 7.3), dos tarjetas de una misma columna pueden compartir posición.

Reglas para el cliente:

- La jerarquía **no depende del orden**: un nodo hijo puede aparecer antes que su padre.
- Al agrupar los hijos de un mismo padre, el cliente conserva el orden de la lista. Así los hermanos quedan ordenados con el mismo criterio que las raíces, y el criterio vive en un solo lugar.

*Por qué hace falta este orden: `position` solo ordena dentro de una columna (D2 §3.1, "posición dentro de la columna"), y D2 §3.5 aclara que la lectura interna de subtareas "no garantiza un orden". `Tarjeta` no tiene fecha de creación en el modelo entidad-relación, así que no hay otro dato para ordenar.*

*Nota para quien implemente la consulta: en la base las columnas se guardan como `por_hacer`, `en_progreso` y `hecho`. En orden alfabético quedarían en otra secuencia, así que el orden de columnas tiene que ser explícito.*

*Estado del código: `findDirectSubtasks` ya ordena las subtareas por `posicion, id` (`pg_card_repository.ts`, L78) **[Código]**, que coincide con las claves 2 y 3 de este orden. No resuelve P14: esa lectura es interna de RN-12, no ordena por columna y D2 §3.5 no le exige un orden.*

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

*Todas las peticiones de este contrato llevan la cabecera `Authorization: Bearer <token>` del mecanismo temporal de la Sección 3. Se omite en los ejemplos por brevedad.*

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
| 1 | No hay sesión: falta la cabecera `Authorization` o el token no es válido (Sección 3) | 401 | `UNAUTHENTICATED` | **[Decisión P8]** |
| 2 | `teamId` no es un UUID | 400 | `INVALID_INPUT` | Validación de entrada (RNF-SEG-03). Que vaya antes de la membresía se toma por analogía con D2 §3.1, porque D2 no define esta operación. El código HTTP: **[Decisión P13]** |
| 3 | El usuario no es miembro del equipo, o el equipo no existe | 403 | `ACCESS_DENIED` | RN-01 y D2 §1 (toda operación de Dashboard verifica la membresía antes de ejecutarse); D2 §3.3 (equipo inexistente = ausente). El código HTTP: **[Decisión P13]** |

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

*En todos los ejemplos, solo `code` forma parte del contrato. El texto de `error` es ilustrativo y técnico (Sección 4.5) **[Decisión P5]**. Las respuestas sin `code` (Sección 4.5) también pueden llegar en esta operación.*

### 6.8 Decisiones que afectan a esta sección

| ID | Decisión | Dónde se aplica |
|---|---|---|
| P2 | Ruta de la consulta del árbol, con `teamId` en la ruta (Sección 2.3, D-4) | 6.1 |
| P3 | Lista plana, sin envoltorio y con todas las tarjetas del equipo | 6.2, 6.3 |
| P4 | `pendingChildrenCount` por nodo, calculado en el servidor según el reparto de la Sección 10.1 | 6.2, 6.3 |
| P5, P8 y P13 | Formato de error y códigos 400, 401 y 403 | 6.7 |
| P14 | Orden de los nodos: `column`, luego `position`, luego `id` | 6.4 |

*Todas están cerradas y aprobadas (Sección 11.5).*

---

## 7. Movimiento de una tarjeta

### 7.1 Operación

| Elemento | Especificación | Respaldo |
|---|---|---|
| Método y ruta | `PATCH /api/teams/{teamId}/cards/{cardId}/move` | **[Decisión del contrato]**. Método confirmado por el responsable de T3.2. Justificación en la Sección 2.3 (D-4) |
| Parámetros de ruta | `teamId` (string, UUID); `cardId` (string, UUID) | Los parámetros: D2 §3.1 (Input). Su ubicación en la ruta: Sección 2.3 (D-4) |
| Cuerpo | `MoveCardRequest` (Sección 4.3): `targetColumn` y `position` | D2 §3.1 (Input) |
| Identidad | `userId` se toma de la sesión; si el cuerpo lo incluye, se ignora | D2 A-2; D2 §3.1 |
| Cerrar una tarjeta | Es esta misma operación con `targetColumn: "DONE"` | RF-ARB-07 §4.3; D1 §3.4; D2 §3.1 |

*Código de éxito: este contrato exige **HTTP 200**, tanto para `MOVED` como para `BLOCKED`. Con `PATCH`, 200 es el código por defecto de NestJS, así que no hace falta fijarlo **[Esperado]**.*

### 7.2 Orden de evaluación

| Paso | Comprobación | Si falla | Respaldo |
|---|---|---|---|
| 1 | Hay sesión: la cabecera `Authorization` trae un token válido (Sección 3) | 401 `UNAUTHENTICATED` | **[Decisión P8]**. Ocurre antes de la operación (D2 A-2) |
| 2 | `teamId` y `cardId` son UUID; `targetColumn` es uno de los tres valores; `position` cumple la regla de la Sección 7.3 | 400 `INVALID_INPUT`. No se consulta la membresía | D2 §3.1 (fallos y ejemplo "Columna inexistente"); D1 §3.4, líneas 1-2. La regla de `position`: **[Decisión del contrato]**. El código: **[Decisión P13]** |
| 3 | El usuario es miembro de `teamId`, según la tabla `membresias` | 403 `ACCESS_DENIED`. No se revela si la tarjeta existe | D2 §3.1; D1 §3.4, líneas 3-5. El código: **[Decisión P13]** |
| 4 | La tarjeta `cardId` existe en el equipo `teamId` | 404 `CARD_NOT_FOUND`, también si la tarjeta es de otro equipo | D2 §3.2; D1 §3.4 (`moveCard`, líneas 1-3); 404: **[Ticket]** |
| 5 | Si `targetColumn` no es `DONE`: se guardan la columna y la posición | — | D2 §3.2; D1 §3.4 (`moveCard`, líneas 4-6) |
| 6 | Si `targetColumn` es `DONE`: se aplica RN-12 (Sección 7.5) | — | D1 §3.4 (`moveCard`, líneas 7-13) |

*El paso 1 lo resuelve un *guard* de NestJS en la capa compartida. Los pasos 2 y 3 los resuelve `BoardController` antes de invocar al servicio. El paso 4 y siguientes los resuelve `CardMoveService.moveCard` (D1 §3.3; D2 §3.2).*

*La membresía (paso 3) **no** se comprueba en el *guard*. En NestJS los *guards* se ejecutan antes que la validación del controlador. Si comprobaran la membresía, se respondería 403 antes que 400, contra este orden, y un `teamId` mal formado llegaría a PostgreSQL y provocaría un error 500. El *guard* solo identifica al usuario (paso 1).*

### 7.3 Regla de `position` **[Decisión del contrato]**

| Aspecto | Regla | Respaldo |
|---|---|---|
| Tipo | Número JSON entero | D2 §3.1 (Input: `position : Integer`) |
| Rango válido | De 1 a 2 147 483 647, ambos incluidos | El mínimo 1 es coherente con los ejemplos de D2 §3.1, que usan `position = 1`, y con el `CHECK (posicion >= 1)` del esquema de `main` **[Código]**. El máximo es el límite de `integer` en PostgreSQL, el tipo de `posicion` en ese esquema **[Código]**, para que un valor mayor sea `INVALID_INPUT` y no un error de la base. Justificación completa en la Sección 2.3 (D-2) |
| Valor fuera de rango, decimal, cadena, `null` o ausente | 400 `INVALID_INPUT`, antes de consultar la membresía | D2 §3.1 (fallos); Sección 7.2, paso 2 |
| Validación de la API y restricción de la base | Son dos barreras distintas, y la segunda no sustituye a la primera. La API valida la petición en el paso 2 de la Sección 7.2 y responde `INVALID_INPUT`. El `CHECK (posicion >= 1)` de la base solo protege los datos guardados. Sin la validación de la API, una posición 0 pasaría la comprobación de membresía, llegaría a la base y violaría el `CHECK`, y un valor mayor que 2 147 483 647 provocaría un error de rango de `integer`. Los dos casos son errores de PostgreSQL, que el filtro global convierte en 500 **[Esperado]**. Un 500 no cumple RNF-SEG-03, que exige validar en el servidor toda entrada del cliente y rechazar las peticiones malformadas "con un error claro". Además, con `BLOCKED` no se escribe nada, así que el `CHECK` ni siquiera se evaluaría y una posición inválida pasaría sin error | RNF-SEG-03; Sección 4.5 (filtro global) **[Código]** |
| Qué guarda el servidor | Exactamente el valor recibido, en la tarjeta movida | D2 §3.7 (`updateColumn(cardId, column, position)`) |
| Otras tarjetas | No se reacomodan: ninguna otra tarjeta cambia de posición, ni en la columna de origen ni en la de destino | D2 §3.1, invariante I-2; D2 §3.7 (solo cambia `cardId`) |
| Posiciones repetidas | Permitidas. Dos tarjetas de una misma columna pueden tener la misma posición; el orden entre ellas lo fija la Sección 6.4 | Consecuencia de la fila anterior |
| Resultado `BLOCKED` | No se guarda la posición ni ningún otro dato | ADR 0003; D2 §3.1 (postcondiciones) |

*El servidor no comprueba que la posición sea contigua ni que no supere el número de tarjetas de la columna destino. Comprobarlo exigiría leer la columna destino, una consulta que no forma parte de las operaciones de D2 §3.*

*Esta regla resuelve P6 y, dentro del alcance de este contrato, OQ-5. D2 §5 sigue listando OQ-5 como abierta hasta que se actualice. Consecuencia para la persistencia: la tabla de tarjetas no puede tener una restricción de unicidad sobre la posición dentro de una columna, porque las posiciones repetidas son válidas. El esquema de `main` cumple las dos condiciones: tiene el `CHECK (posicion >= 1)` y no tiene `UNIQUE` sobre la posición **[Código]**.*

### 7.4 Convención temporal al cerrar una tarjeta **[Decisión del contrato]**

Cuando el cliente cierra una tarjeta desde el árbol, o la mueve a otra columna sin que el usuario elija una posición, calcula `position` así:

> `position` = 1 + la mayor `position` entre los nodos de la última respuesta del árbol cuyo `column` es `targetColumn`, sin contar la propia tarjeta. Si no hay ninguno, `position` = 1.

- **Efecto:** la tarjeta queda al final de la columna destino.
- **Ejemplo con el árbol de la Sección 6.6:** en `DONE` solo está S1, con posición 1. Cerrar Q o P se envía con `position: 2`. Mover P a `TO_DO`, donde están S2 (1) y Q (2), se envía con `position: 3`.
- **Quién la usa:** es el criterio común para la interfaz del árbol (T4.1) y para las pruebas de integración y sus evidencias (T5.2), de modo que ambos envían exactamente la misma petición.
- **El servidor no la comprueba:** acepta cualquier posición válida según la Sección 7.3. Una petición enviada sin la interfaz, por ejemplo desde Postman, puede usar otro valor válido.
- **Concurrencia:** si dos miembros cierran tarjetas a la vez con el mismo árbol, ambas pueden quedar con la misma posición. Es válido (Sección 7.3) y el orden entre ellas lo fija la Sección 6.4 **[Decisión P14]**.
- **Si el resultado es `BLOCKED`:** no se guarda nada; el siguiente intento recalcula la posición con un árbol actualizado.
- **Por qué es temporal:** rige hasta que el equipo defina cómo elige el usuario la posición dentro de una columna (CU-26) y si deben reacomodarse las demás tarjetas. Cambiarla no cambia la forma de la petición.

### 7.5 RN-12 al mover a `DONE`

1. El servidor lee las subtareas **directas** de la tarjeta (D2 §3.5).
2. Cuenta las que no están en `DONE` (D2 §3.6; RF-ARB-07 §2).
3. Si hay **una o más**: responde `BLOCKED` con ese número. La tarjeta sigue en su columna y no se modifica ningún dato (ADR 0003; AC-ARB-07.1, .3 y .4; D2 §3.1, postcondiciones).
4. Si hay **cero**, o la tarjeta no tiene subtareas: guarda `DONE` y la posición, y responde `MOVED` (AC-ARB-07.2; D2 §3.1, ejemplo "Padre sin subtareas").

Además:

- La lectura de las subtareas y el guardado deben ser una sola operación atómica (D2 §3.1, invariante I-3; ADR 0003; RF-ARB-07 §2, Risk 2). El mecanismo para lograrlo **[Pendiente OQ-4]** es interno del servidor y no cambia la forma de las peticiones ni de las respuestas. La condición sigue vigente en este contrato (ver "Atomicidad: estado actual").
- Mover una tarjeta nunca mueve a su padre ni a otra tarjeta (RN-13; D2 §3.1, invariante I-2).
- Cuando el destino no es `DONE`, no se aplica nada de lo anterior (Sección 5.3).

**Atomicidad: estado actual**

| Aspecto | Contenido | Tipo |
|---|---|---|
| Condición exigida | La comprobación de RN-12 y el guardado forman una sola unidad: si dos miembros actúan a la vez, uno cierra el padre y otro devuelve una subtarea a `IN_PROGRESS`, el resultado no puede dejar un padre en `DONE` con una subtarea pendiente | D2 §3.1 (I-3); ADR 0003; RF-ARB-07 §2, Risk 2 |
| Mecanismo disponible | `DbService` solo ofrece `query()` sobre un `Pool` de `pg`, sin transacciones (`db_service.ts`) **[Código]**. `findDirectSubtasks` y `updateColumn` son dos consultas separadas (`pg_card_repository.ts`, L76–91) **[Código]**, y cada llamada a `query()` del `Pool` puede usar una conexión distinta **[Esperado]**. Con estas piezas, la lectura y el guardado no son atómicos | **[Código]**, **[Esperado]** |
| Limitación actual | Mientras no exista el mecanismo, el servidor no cumple la condición ante movimientos simultáneos. El caso secuencial de AC-ARB-07.1 a AC-ARB-07.4 no se ve afectado | Deducción a partir de las dos filas anteriores |
| Qué dice el código sobre el riesgo | El comentario de `pg_card_repository.ts` (L20–24, `main`) dice que en este incremento "se acepta el riesgo y se deja anotado, como acordo David en la interfaz", y que se resolverá al conectar T2.2. Los comentarios de `card_repository.ts` y `card_move_service.ts` del PR #27 (abierto) dicen lo mismo y ubican la solución en las transacciones de `DbService` | **[Código]**; **[Estado del código]** |
| Qué no está decidido | Esos comentarios son anotaciones de los autores del código. No consta una decisión del equipo ni de la revisora que acepte el riesgo, y que se resuelva en T2.2 solo figura en esos comentarios. **Requiere la confirmación de David (T2.1, T2.2) y de Silvana (T1.2)**, con la aprobación de la revisora para este contrato | **[Por confirmar]** |

### 7.6 Respuestas

| HTTP | Situación | Cuerpo | Respaldo |
|---|---|---|---|
| 200 | Movimiento realizado | `{ "outcome": "MOVED", "pendingCount": 0 }` | D2 §3.1 (Output) |
| 200 | RN-12 impidió el cierre | `{ "outcome": "BLOCKED", "pendingCount": n }`, con n ≥ 1 | Que sea un resultado y no un fallo: D1 §3.2 (nota); D1 §3.3; D2 §3, convenciones; D2 §3.1 (Output). El código 200: **[Decisión del contrato]** |
| 400 | Entrada inválida | `{ "code": "INVALID_INPUT", "error": "..." }` | **[Decisión P13]**, **[Decisión P5]** |
| 401 | Sin sesión | `{ "code": "UNAUTHENTICATED", "error": "..." }` | **[Decisión P8]**, **[Decisión P5]** |
| 403 | No es miembro del equipo | `{ "code": "ACCESS_DENIED", "error": "..." }` | **[Decisión P13]**, **[Decisión P5]** |
| 404 | La tarjeta no existe en el equipo | `{ "code": "CARD_NOT_FOUND", "error": "..." }` | 404: **[Ticket]**. Cuerpo: **[Decisión P5]** |
| 500 | Error interno | `{ "error": "Error interno del servidor" }` | **[Código]** (`app_exception_filter.ts`) |

**Los dos conteos:**

| | `pendingChildrenCount` del árbol (`CardNode`, Sección 6.2) | `pendingCount` de la respuesta de movimiento (`MoveCardResponse`, Sección 4.4) |
|---|---|---|
| Qué mide | Subtareas directas del nodo fuera de `DONE`, en el momento de la lectura | Con `BLOCKED`: subtareas directas fuera de `DONE` cuando se evaluó RN-12. Con `MOVED`: un valor fijo de 0 |
| ¿Describe siempre las subtareas? | Sí | Solo con `BLOCKED`. Con `MOVED` y destino distinto de `DONE`, no: el servidor no las lee (D2 §3.2) |
| Respaldo | **[Decisión P4]** | D2 §3.1 y §3.2 (Output) |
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

- **`ValidationError` (400 con `{ error }`) solo puede usarse para `INVALID_INPUT`.** No debe usarse para `BLOCKED`, porque cambiaría el código a 400 y se perdería `pendingCount`. Tampoco para `CARD_NOT_FOUND`, porque saldría 400 en lugar de 404. Incluso para `INVALID_INPUT`, con el filtro actual la respuesta saldría sin `code` (Sección 4.5), y este contrato lo exige **[Decisión P5]**.
- **`CARD_NOT_FOUND` responde HTTP 404, y lo traduce la capa HTTP, no el servicio.** El servicio de dominio no conoce HTTP ni lanza excepciones HTTP (D1 §4: `CardMoveService` "no sabe nada de HTTP").

**Formas válidas de traducir `CARD_NOT_FOUND`.** El contrato exige la respuesta (HTTP 404 y su cuerpo), no el mecanismo. Cualquiera de estas dos la cumple:

| Alternativa | Cómo funciona | Por qué respeta D1 |
|---|---|---|
| 1. Error de dominio traducido por el filtro global | El servicio lanza un error de dominio propio, sin dependencias de HTTP. El filtro global de excepciones lo reconoce y responde 404 | El servicio sigue sin conocer HTTP (D1 §4); la traducción ocurre en el filtro, que ya es el único punto donde los errores se convierten en respuestas HTTP (`app_exception_filter.ts`) |
| 2. Traducción en el controlador | El servicio señala la tarjeta ausente (con un error de dominio o un resultado) y `BoardController` arma la respuesta 404 | Es la lectura literal de D1 §3.3: `BoardController` "arma la respuesta (`MOVED`, `BLOCKED` o `CARD_NOT_FOUND`)" |

En las dos, el cuerpo es el de la Sección 8.1, con `code` **[Decisión P5]**. Este contrato no elige una alternativa ni asigna quién la implementa.

**Estado del código** (informativo; no es fuente del contrato):

- En `main` no existe ninguna de las dos: no hay servicio de movimiento ni controlador. Sí existe `PgCardRepository.findById`, que devuelve `null` cuando la tarjeta no existe en el equipo, incluida una tarjeta de otro equipo (`pg_card_repository.ts`, L66–72) **[Código]**.
- El PR #27 (T2.1, abierto) sigue la alternativa 1: `CardMoveService` lanza el error de dominio `NotFoundError` cuando `findById` devuelve `null`, y el filtro lo traduce a 404 con `{ "error": "La tarjeta no existe" }`, sin `code` **[Estado del código]**. El código HTTP coincide con el contrato; al cuerpo le falta `code`, que es obligatorio según P5 (Sección 4.5). El mismo PR devuelve `MoveResult.blocked(n)` sin lanzar excepciones, como pide la Sección 7.8.
- El PR #35 (T3.2, abierto) usa un servicio de prueba y no traduce `CARD_NOT_FOUND` **[Estado del código]**.

### 7.7 Ejemplos

Estado de partida en todos los casos: el árbol de la Sección 6.6. La ruta base es `/api/teams/0a000000-0000-4000-8000-00000000000a/cards`. Las posiciones de E1, E2 y E3 siguen la convención de la Sección 7.4. E4 y E5 son peticiones directas y usan `position: 1`, que es un valor válido.

**E1. Cerrar una tarjeta sin subtareas → MOVED** (D2 §3.1, "Padre sin subtareas")

```http
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000004/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000001/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0c000000-0000-4000-8000-000000000099/move HTTP/1.1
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

Respuesta: **HTTP 400 [Decisión P13]**. No se consulta la membresía y P no cambia.

```json
{
  "code": "INVALID_INPUT",
  "error": "targetColumn no es una columna valida"
}
```

**E6. Sin sesión → UNAUTHENTICATED [Decisión P8]**

Cualquier petición de movimiento sin una sesión activa (sin la cabecera `Authorization` o con un token no válido, Sección 3) recibe **HTTP 401**:

```json
{
  "code": "UNAUTHENTICATED",
  "error": "No hay una sesion activa"
}
```

*Solo `code`, `outcome` y `pendingCount` forman parte del contrato. El texto de `error` es ilustrativo **[Decisión P5]**. El catálogo completo de casos, incluidos AC-ARB-07.3 (varias pendientes) y AC-ARB-07.4 (petición directa), está en la Sección 9.*

### 7.8 Correspondencia con el modelo interno

`MoveResult` es el resultado **interno** de `CardMoveService.moveCard` (D1 §3.2). La respuesta HTTP es otra estructura, y la construye `BoardController` (D1 §3.2, nota bajo el diagrama; D1 §3.3). La implementación de T2.1 se alinea con esta tabla: según los tickets, T2.1 depende de T3.1.

| Resultado interno | Quién lo produce | Respuesta HTTP |
|---|---|---|
| `MoveResult.success()`: `isMoved() = true`, `getPendingCount() = 0` | `CardMoveService.moveCard` | 200 `{ "outcome": "MOVED", "pendingCount": 0 }` |
| `MoveResult.blocked(n)`: `isMoved() = false`, `getPendingCount() = n` | `CardMoveService.moveCard` | 200 `{ "outcome": "BLOCKED", "pendingCount": n }` |
| Fallo `CARD_NOT_FOUND` (no es un `MoveResult`; D2 §3.2) | `CardMoveService.moveCard` lo señala sin conocer HTTP; la capa HTTP lo traduce (Sección 7.6) | 404 `{ "code": "CARD_NOT_FOUND", "error": "..." }` |
| Fallo `INVALID_INPUT` | `BoardController`, antes de invocar al servicio (D1 §3.4) | 400 **[Decisión P13]** |
| Fallo `ACCESS_DENIED` | `BoardController`, antes de invocar al servicio (D1 §3.4) | 403 **[Decisión P13]** |

Reglas que se derivan de las fuentes:

- `MoveResult` **no cambia** y el JSON **no** es su serialización (Sección 4.4).
- El valor `outcome` se obtiene **solo** de `isMoved()`, y `pendingCount` **solo** de `getPendingCount()` (D1 §3.2, nota).
- El servicio no lanza ninguna excepción para `BLOCKED`: devuelve `MoveResult.blocked(n)` (D1 §3.4, línea 11; D2 §3.2).
- El `pendingChildrenCount` del árbol (Sección 6.2) **no** sale de `MoveResult`: `MoveResult` solo existe como resultado de un movimiento. Cómo se calcula el `pendingChildrenCount` en el servidor no lo define este contrato.

### 7.9 Casos que este contrato no define

| Caso | Situación |
|---|---|
| Mover una tarjeta a la columna en la que ya está | **[Pendiente OQ-2]**. D2 §3.1 lo pone como precondición sin definir la respuesta |
| Mecanismo de atomicidad | **[Pendiente OQ-4]**. Es interno del servidor y no cambia la forma de las peticiones ni de las respuestas. La condición sigue vigente; el código disponible no la cumple ante movimientos simultáneos y la aceptación de ese riesgo está por confirmar (Sección 7.5, "Atomicidad: estado actual") |
| Evento en tiempo real a los demás miembros cuando el resultado es `MOVED` | Requisito vigente (D2 §3.1; RF-KAN-05; RNF-REN-02). Su contrato no se define aquí; la propuesta inicial y el seguimiento están en la Sección 11.6 **[Propuesta P9]** |
| Un padre en `DONE` que queda con una subtarea pendiente tras un movimiento | Se puede producir con esta operación (Sección 5.5) **[Pendiente OQ-3]** |
| Cómo elige el usuario una posición concreta dentro de una columna | Fuera de este contrato (CU-26). Mientras tanto rige la convención de la Sección 7.4 |

### 7.10 Decisiones que afectan a esta sección

**Seguimiento fuera de este contrato**

| ID | Tema | Dónde se aplica |
|---|---|---|
| P9 | Contrato y seguimiento del evento en tiempo real | 7.9, 11.6 |

**Cerradas**

| ID | Decisión | Dónde se aplica |
|---|---|---|
| P1 | `BLOCKED` con HTTP 200; se descarta 409/422 | 7.6, 7.7 (E2), 7.8 |
| P5 | Formato de error `{ code, error }` | 7.6, 7.7 |
| P8 | 401 con `UNAUTHENTICATED` y mecanismo temporal de tokens de desarrollo | 7.2, 7.6, 7.7 (E6) |
| P13 | 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED` | 7.2, 7.6, 7.7 (E5), 7.8 |
| P14 | Orden de los nodos, del que depende el orden entre posiciones repetidas | 7.3, 7.4 (definida en 6.4) |
| P2 (movimiento) | `PATCH /api/teams/{teamId}/cards/{cardId}/move` | 7.1, 7.7, 9 |
| P6 y OQ-5 (en este contrato) | Regla de `position` | 7.3 |
| — | Convención temporal al cerrar una tarjeta | 7.4 |

*La lista consolidada de decisiones está en la Sección 11.*

---

## 8. Catálogo de errores

### 8.1 Errores con `code`

Todos usan el cuerpo `ErrorResponse` (Sección 4.5): `{ "code": "<code>", "error": "<descripción técnica>" }` **[Decisión P5]**. Solo `code` forma parte del contrato; el texto de `error` no se muestra al usuario.

| `code` | HTTP | Operaciones | Cuándo ocurre | Estado de los datos | Respaldo |
|---|---|---|---|---|---|
| `UNAUTHENTICATED` | 401 | Consulta del árbol y movimiento | No hay una sesión activa: en este incremento, falta la cabecera `Authorization` o su token no es válido (Sección 3) | Sin cambios | **[Decisión P8]** |
| `INVALID_INPUT` | 400 | Consulta del árbol y movimiento | `teamId` o `cardId` no son UUID; `targetColumn` no es uno de los tres valores de la Sección 4.1; `position` no cumple la Sección 7.3 | Sin cambios. No se consulta la membresía | El fallo: D2 §3.1. El código HTTP: **[Decisión P13]** |
| `ACCESS_DENIED` | 403 | Consulta del árbol y movimiento | El usuario no es miembro de `teamId`, o el equipo no existe. No revela si la tarjeta existe | Sin cambios | El fallo: D2 §3.1 y §3.3. El código HTTP: **[Decisión P13]** |
| `CARD_NOT_FOUND` | 404 | Solo movimiento | No existe una tarjeta `cardId` en el equipo `teamId`, incluida una tarjeta que existe en otro equipo | Sin cambios | El fallo: D2 §3.2. El código HTTP: **[Ticket]** |

**Orden de evaluación.** Si se cumplen varias condiciones a la vez, se responde la primera de esta lista: `UNAUTHENTICATED`, `INVALID_INPUT`, `ACCESS_DENIED`, `CARD_NOT_FOUND` (Secciones 6.7 y 7.2; D1 §3.4).

*`BLOCKED` no figura en este catálogo porque no es un error: es una respuesta HTTP 200 (Sección 7.6).*

### 8.2 Respuestas de error sin `code`

El cliente puede recibir respuestas de error que no siguen `ErrorResponse`. Las cuatro primeras filas son las de la Sección 4.5; las demás completan los casos que debe manejar el cliente.

| Caso | Qué recibe el cliente | Tipo |
|---|---|---|
| Error interno | HTTP 500 con `{ "error": "Error interno del servidor" }` | **[Código]** |
| Ruta inexistente | HTTP 404 con el cuerpo por defecto de NestJS: `{ "message": "Cannot <MÉTODO> <ruta>", "error": "Not Found", "statusCode": 404 }` | **[Esperado]** |
| La API no responde y el proxy de Vite devuelve el error | Respuesta sin cuerpo JSON | La existencia del caso: **[Código]**. El código HTTP exacto: **[Esperado]** |
| JSON mal formado en el cuerpo de la petición | HTTP 400 producido antes de llegar al controlador; su cuerpo no se ha verificado | **[Esperado]** |
| `INVALID_INPUT` producido con `ValidationError` y el filtro actual | HTTP 400 con `{ "error": "<mensaje>" }`, sin `code` (Secciones 4.5 y 7.6) | **[Código]** |
| `CARD_NOT_FOUND` producido con `NotFoundError`, si se integra el PR #27 tal como está | HTTP 404 con `{ "error": "<mensaje>" }`, sin `code` (Sección 4.5) | **[Estado del código]** |
| El navegador no puede contactar con el servidor de desarrollo | No hay respuesta HTTP: `fetch` lanza una excepción | **[Esperado]** |

*Un mismo código HTTP puede llegar con o sin `code`: un 404 puede ser `CARD_NOT_FOUND` o una ruta inexistente, y un 400 puede ser `INVALID_INPUT` o un JSON mal formado. Por eso el cliente decide por `code`, no solo por el código HTTP. Mientras las implementaciones respondan sin `code` (Sección 4.5), el cliente clasificará esos errores como genéricos según la Sección 8.3, paso 4.*

### 8.3 Reglas de interpretación para el cliente (`frontend/src/api.ts`)

| Paso | Condición | Clasificación | Qué hace el cliente |
|---|---|---|---|
| 1 | `fetch` lanza una excepción | Error de conexión | Mensaje genérico de conexión |
| 2 | `response.ok` (HTTP 200) | Respuesta correcta | Consulta del árbol: lee la lista de `CardNode`. Movimiento: lee `MoveCardResponse` y decide por `outcome`. `MOVED` es un movimiento realizado. `BLOCKED` **no es un error**: es un resultado con `pendingCount` |
| 3 | `!response.ok` y el cuerpo es JSON con un `code` de la Sección 8.1 | Error de negocio | Mensaje específico para ese `code` **[Decisión P5]** |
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
| `UNAUTHENTICATED` | Ninguna fuente de diseño lo describe. Mensaje que pida iniciar sesión | **[Decisión P8]** |
| Errores sin `code` y de conexión | Devuelve la tarjeta y muestra un mensaje genérico | Por analogía con los fallos de D2 §1.1 |

---

## 9. Ejemplos completos

### 9.1 Datos de partida

Todos los casos de esta sección parten del árbol de la Sección 9.2, salvo el de la Sección 9.4, que es una secuencia. Los identificadores son ilustrativos. El equipo A es el de la Sección 6.6.

| Usuario | Situación |
|---|---|
| ana | Miembro del equipo A, con sesión activa. Envía todas las peticiones salvo las de las Secciones 9.9 y 9.10 |
| luis | Usuario con sesión activa que no es miembro del equipo A |

*Los nombres ana y luis son los de los ejemplos de D2 §3.1. Cada uno se identifica con su propio token de desarrollo en la cabecera `Authorization: Bearer <token>` (Sección 3); la cabecera se omite en los ejemplos por brevedad. Para que los casos sean reproducibles, la base de prueba necesita a ana como miembro del equipo A en `membresias` y a luis sin esa membresía.*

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

Respuesta: **HTTP 200**, ordenada según la Sección 6.4 **[Decisión P14]**.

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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000112/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000101/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000101/move HTTP/1.1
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
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move HTTP/1.1
Content-Type: application/json
```

```json
{
  "targetColumn": "DONE",
  "position": 0
}
```

Respuesta: **HTTP 400 [Decisión P13]**. `position` es menor que 1 (Sección 7.3). No se consulta la membresía y R2 no cambia.

```json
{
  "code": "INVALID_INPUT",
  "error": "position debe ser un entero entre 1 y 2147483647"
}
```

### 9.9 Error 401 — Sin sesión

La misma petición de la Sección 9.3, enviada sin la cabecera `Authorization` o con un token que no está en la configuración del servidor (Sección 3).

Respuesta: **HTTP 401 [Decisión P8]**. No se evalúa nada más.

```json
{
  "code": "UNAUTHENTICATED",
  "error": "No hay una sesion activa"
}
```

### 9.10 Error 403 — Usuario que no es miembro del equipo

luis envía la misma petición de la Sección 9.3.

Respuesta: **HTTP 403 [Decisión P13]**. R2 no cambia. Si luis enviara la petición con la tarjeta inexistente de la Sección 9.11, recibiría la misma respuesta, porque la membresía se comprueba antes de buscar la tarjeta.

```json
{
  "code": "ACCESS_DENIED",
  "error": "El usuario no es miembro del equipo"
}
```

### 9.11 Error 404 — Tarjeta inexistente

ana intenta mover una tarjeta que no existe en ningún equipo. El caso de una tarjeta de otro equipo está en la Sección 7.7 (E4) y responde igual.

```http
PATCH /api/teams/0a000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000999/move HTTP/1.1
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
| Error 401 | 9.9 | 7.7 (E6) | **[Decisión P8]** |
| Error 403 | 9.10 | 6.7 | D2 §3.1 |
| Error 404 | 9.11 | 7.7 (E4, tarjeta de otro equipo) | D2 §3.1; **[Ticket]** |

*En todos los ejemplos, solo `code`, `outcome`, `pendingCount` y los campos de `CardNode` forman parte del contrato. El texto de `error` es ilustrativo **[Decisión P5]**.*

---

## 10. Correspondencia con el diseño

La correspondencia entre `MoveResult`, los fallos de dominio y las respuestas HTTP está en la Sección 7.8, y esta sección no la repite. Aquí se resume qué exige el contrato a cada frente de trabajo. Los frentes se identifican por los tickets; esta sección no asigna tareas nuevas a ninguna persona.

### 10.1 Persistencia en PostgreSQL (T1.1, T1.2)

- **No existe una columna ni un valor "bloqueado".** La tarjeta guarda solo su columna (`por_hacer`, `en_progreso`, `hecho`); "bloqueado" se calcula (Sección 5.4; D2 §2.1 y §2.4). El ticket T1.1 pide lo contrario y debe corregirse (Sección 11.4).
- **Sin restricción `UNIQUE` sobre la posición dentro de una columna.** Las posiciones repetidas son válidas (Sección 7.3).
- **`posicion` es `integer NOT NULL DEFAULT 1 CHECK (posicion >= 1)`** en el esquema de `main` (`001_rf_arb_07.sql`, L86–87; PR #34, fusionado) **[Código]**. La base rechaza 0 y los negativos y admite el rango de la Sección 7.3. El `CHECK` no sustituye a la validación de la API (Sección 7.3).
- **`titulo` no nulo**, confirmado por el esquema de `main` (`varchar(200) NOT NULL`, L82) **[Código]**.
- **Traducción de columnas implementada:** `PgCardRepository` convierte entre `Column` y los valores de la base con `columnToDb` y `dbToColumn` (`pg_card_repository.ts`, L26–38) **[Código]**. Los valores de la base no salen del servidor (Sección 3).
- **El orden de columnas es explícito**, no alfabético (Sección 6.4).
- **Toda lectura y escritura filtra por equipo** (D2 §1; D2 §3.1, invariante I-4). `findById` filtra por `equipo_id`; `findDirectSubtasks` y `updateColumn` filtran por `padre_id` o `id` y dependen de que `findById` haya confirmado antes la tarjeta en el equipo (D2 §3.5; Sección 6.3) **[Código]**.
- **Integridad de `padre_id`:** la base garantiza que el padre existe o es nulo y que una tarjeta no es su propio padre. No garantiza que el padre sea del mismo equipo (RN-06) ni que no haya ciclos largos (RN-11). Eso depende de la lógica del Módulo Dashboard (D2 §2.4), que todavía no existe (Sección 6.3).
- **Lectura del árbol.** La consulta de la Sección 6 necesita todas las tarjetas del equipo, con título y padre, y el `pendingChildrenCount` de cada una. `PgCardRepository` ya existe en `main` (PR #36), pero solo implementa las tres operaciones de D1 §3.2 y D2 §3 (`findById`, `findDirectSubtasks` y `updateColumn`), y su fila (`CardRow`) no trae `titulo` ni `padre_id` **[Código]**. Ninguna cubre esta lectura y no hay ningún cálculo de `pendingChildrenCount`. El índice `ix_tarjetas_equipo_id` ya soporta la consulta por equipo (L102) **[Código]**. Los tickets T1.2 ("obtener nodos/hijos") y T3.2 ("GET árbol/nodos") la mencionan.

  **Reparto entre capas [Decisión P4]:**

  | Capa | Qué hace | Por qué |
  |---|---|---|
  | 1. Contrato JSON (este documento, T3.1) | Forma de `CardNode`, significado de `pendingChildrenCount` (solo hijos directos fuera de `DONE`), orden y errores | Es la interfaz entre cliente y servidor |
  | 2. Repositorio | Una operación nueva que lee en una sola consulta, filtrada por `equipo_id`, todas las tarjetas del equipo con `id`, `padre_id`, `titulo`, `columna` y `posicion`. No calcula nada | Es solo acceso a datos, como `PgCardRepository`. El índice `ix_tarjetas_equipo_id` ya soporta la consulta |
  | 3. Servicio | Agrupa las tarjetas por padre y calcula `pendingChildrenCount` **reutilizando `CompletionRule.countPending`** | La definición de "subtarea pendiente" queda en un solo lugar, la misma que aplica RN-12 al cerrar. Se prueba sin base de datos (RNF-MAN-02) |
  | 4. Controlador | Expone el `GET` de la Sección 6.1 y convierte el resultado en `CardNode` | Según D1, el controlador solo traduce entre HTTP y el servicio |

  *Alternativas descartadas: calcular el conteo en SQL (`COUNT ... WHERE columna <> 'hecho'`) duplicaría la definición de "pendiente" fuera de `CompletionRule`; si cambiara (Open Question 3 de RF-ARB-07), el árbol y RN-12 podrían contradecirse. Calcularlo en el controlador pondría una regla de negocio en la capa HTTP. Como los equipos son pequeños (de 3 a 8 personas), el cálculo en memoria no afecta al rendimiento.*

  *Tipo de datos: `Card` (D1 §3.2) omite a propósito el título y el padre. La lectura del árbol usa un tipo de fila propio (por ejemplo, `CardTreeRow`) en lugar de ampliar `Card`, para no cambiar el modelo que usa el movimiento.*

  *Responsable: Hare implementa P4. La operación del repositorio se coordina con Silvana, dueña de `PgCardRepository` (T1.2), y la ruta `GET` con Fredy (T3.2). El resultado tiene que cumplir la Sección 6.3.*
- **Membresía para el 403.** La tabla `membresias` del esquema de `main` relaciona `usuario_id` con `equipo_id`, con `UNIQUE (usuario_id, equipo_id)` **[Código]**. La comprobación de la Sección 7.2 (paso 3) usa una consulta del tipo `SELECT id FROM membresias WHERE usuario_id = $1 AND equipo_id = $2` (la operación `findMembership` de D2, cambio C4). Responsable: Silvana, como ampliación de T1.2, junto con los datos de prueba de la Sección 9.1 (ana miembro del equipo A, luis no).
- **Atomicidad** de la lectura de subtareas y el guardado al cerrar **[Pendiente OQ-4]**. La condición sigue vigente. `DbService` no ofrece transacciones, y aceptar el riesgo en este incremento está por confirmar (Sección 7.5, "Atomicidad: estado actual").

### 10.2 Lógica de negocio (T2.1, T2.2)

- **RN-12 devuelve `MoveResult.blocked(n)`**, sin lanzar ninguna excepción y sin `ValidationError` (Secciones 7.6 y 7.8; D1 §3.4). El ticket T2.1 pide lo contrario y debe corregirse (Sección 11.4). El PR #27 (abierto) ya sigue el contrato en este punto **[Estado del código]**.
- **`CARD_NOT_FOUND` se señala sin conocer HTTP** (D1 §4), con un mecanismo que la capa HTTP pueda traducir a 404. `ValidationError` no sirve para esto, porque el filtro la convierte en 400 (Sección 7.6).
- **Si el destino no es `DONE`, no se leen las subtareas** (D2 §3.2).
- **Solo cuentan las subtareas directas** (Sección 5.2).
- **Se guarda la posición recibida y no se reacomodan otras tarjetas** (Sección 7.3). El servicio no valida la entrada ni la membresía: lo hace `BoardController` antes de invocarlo (D2 §3.2, precondiciones).
- **T2.2** conecta el repositorio real; no cambia nada de este contrato.

### 10.3 Controlador (T3.2)

- **Rutas y métodos** de las Secciones 6.1 y 7.1: `PATCH /api/teams/{teamId}/cards/{cardId}/move` y `GET /api/teams/{teamId}/cards` **[Decisión P2]**. Con un prefijo común `api/teams/:teamId/cards`, las dos operaciones caben en el mismo controlador (Sección 2.3, D-4).
- **Orden de evaluación** de la Sección 7.2. `userId` sale de la sesión y el del cuerpo se ignora (Sección 3).
- **Identificación temporal (401):** un *guard* de NestJS en la capa compartida lee `Authorization: Bearer <token>` y lo compara con `DEV_AUTH_TOKENS` (Sección 3). Responsable: David o Fredy. Debe hacerlo **una sola persona**, porque la pieza la comparten todos los módulos.
- **Membresía (403):** `BoardController` llama a `findMembership` después de validar la entrada y antes de invocar al servicio. Nunca en el *guard* (Sección 7.2). Responsable: Fredy (T3.2).
- **Códigos y cuerpos (P5 y P13):** 400, 401, 403 y 404 responden `{ code, error }` (Sección 4.5).
- **La respuesta del movimiento se construye a partir de `MoveResult`** según la Sección 7.8; la instancia no se devuelve tal cual.
- **`CARD_NOT_FOUND` → HTTP 404**, con cualquiera de las dos formas de traducción de la Sección 7.6 (filtro global o controlador; D1 §3.3 y §4).
- **`ValidationError` solo para `INVALID_INPUT`**. Con el filtro actual esa respuesta sale sin `code`, y hay que corregirlo (Sección 4.5).
- **La consulta del árbol** devuelve la lista completa del equipo, en el orden de la Sección 6.4 **[Decisión P14]**.
- **Pruebas en Postman:** el "rechazo por RN-12" se comprueba como HTTP 200 con `outcome: "BLOCKED"` (Sección 7.6). Los casos de la Sección 9 sirven como guion. Para 401, 403 y 200, la colección usa un token de desarrollo por usuario (ana y luis) y una petición sin cabecera `Authorization`.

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

### 11.1 Propuestas que siguen abiertas

| ID | Tema | Propuesta actual | Secciones | Afecta a |
|---|---|---|---|---|
| P9 | Evento en tiempo real | El requisito se mantiene. Su contrato definitivo queda fuera de este documento en este incremento, con la propuesta inicial y el seguimiento de la Sección 11.6 | 1, 7.9, 11.6 | T3.2, T4.2, T5.1, T5.2 |
*Es la única propuesta que queda, y es un seguimiento fuera de este contrato. Las demás (P2, P3, P4, P5, P8, P11, P13 y P14) las aprobó la revisora y están en la Sección 11.5.*

### 11.2 Preguntas abiertas de D2

| ID | Pregunta | Efecto en el contrato | Secciones | Estado y quién la confirma |
|---|---|---|---|---|
| OQ-1 | Dónde se guarda la sesión, cómo se invalida y quién es su dueño | Condiciona el mecanismo definitivo de identidad | 1, 3, 4.6 | Abierta para el login definitivo. `main` no tiene sesión **[Código]**. Para este incremento rige el mecanismo temporal de tokens de desarrollo (Sección 3, P8), que no cambia las respuestas cuando llegue el login |
| OQ-2 | Qué ocurre al mover una tarjeta a la columna en la que ya está | Respuesta no definida | 5.3, 7.9 | Abierta. RF-ARB-07 §4.3 y D2 §3.1 la ponen como precondición sin definir la respuesta. La decide el equipo al actualizar D2 |
| OQ-3 | Qué hacer con un padre en `DONE` que queda con una subtarea pendiente | El contrato solo lo representa; no lo resuelve | 5.5, 7.9 | Abierta. Coincide con las Open Questions 1 y 2 de RF-ARB-07 y con la "cobertura parcial de RN-12" del ADR 0003. La decide el equipo |
| OQ-4 | Cómo se logra que la lectura de subtareas y el guardado sean atómicos | Interno del servidor; no cambia la forma de las peticiones ni de las respuestas. La condición sigue vigente | 7.5, 7.9, 10.1 | Abierta. Hoy no hay mecanismo **[Código]**. La aceptación temporal del riesgo la deben confirmar David y Silvana (Sección 7.5) |
| OQ-10 | Aprobación de los mecanismos propuestos en D2 §2.4, entre ellos la clave foránea compuesta para RN-06 | Si no se adopta, la pertenencia del padre al equipo depende solo de la lógica del servidor | 6.3, 10.1 | Abierta. La decide el equipo (D2 §5) |

*OQ-5 queda resuelta dentro de este contrato (Sección 7.3), pero D2 §5 la sigue listando como abierta (Sección 11.4).*

### 11.3 Puntos confirmados en esta versión

| Punto | Confirmación | Sección |
|---|---|---|
| `Tarjeta.titulo` no admite nulos | Esquema de `main`: `titulo varchar(200) NOT NULL` (L82) | 4.2 |
| `Tarjeta.posicion` es `integer` (máximo 2 147 483 647), con `DEFAULT 1` y `CHECK (posicion >= 1)`, sin `UNIQUE` | Esquema de `main`: `posicion integer NOT NULL DEFAULT 1 CHECK (posicion >= 1)` (L86–87; PR #34, fusionado) | 4.2, 7.3, 10.1 |
| Traducción entre `Column` y los valores de la base | `columnToDb` y `dbToColumn` en `pg_card_repository.ts` (L26–38; PR #36, fusionado) | 3, 10.1 |
| Integridad de `padre_id` en la base | Clave foránea con `ON DELETE SET NULL` (L80) y `ck_tarjetas_padre_distinto` (L93). La base no cubre RN-06 ni los ciclos largos de RN-11 | 6.3, 10.1 |
| La lectura del árbol y `pendingChildrenCount` no están implementados | `PgCardRepository` solo ofrece `findById`, `findDirectSubtasks` y `updateColumn` | 4.2, 10.1 |
| Identificador de Jira de T3.1 | `SLAC-7` | 0 |

**Puntos por confirmar**

| Punto | Quién lo confirma | Sección |
|---|---|---|
| Si se acepta, solo para este incremento, que la lectura de subtareas y el guardado no sean atómicos, y cuándo se resuelve | David (T2.1, T2.2) y Silvana (T1.2), con la aprobación de la revisora | 7.5 |

### 11.4 Acciones fuera de este documento

| Acción | Motivo | Sección |
|---|---|---|
| Corregir el criterio del ticket T1.1 que pide una columna de estado con "bloqueado" | Contradice D2 §2.1 y §2.4 | 5.4, 10.1 |
| Corregir el criterio del ticket T2.1 que pide lanzar `ValidationError` al bloquear | Contradice D1 y D2; cambiaría el código a 400 y perdería `pendingCount` | 7.6, 10.2 |
| Corregir el ticket T3.1: los códigos 400/422 para RN-12 y la autoría "en conjunto con Deisy" | El contrato responde 200 para `BLOCKED`; el autor es Hare | 0, 7.6 |
| Trasladar a D1 y D2 las propuestas D-1 a D-5 de la Sección 2.3, aceptadas por la revisora | Que el diseño y el contrato coincidan, sin que el contrato reemplace a D1 y D2 | 2.3 |
| Actualizar el diagrama 04 a HTTP 200 para `BLOCKED` | Está desactualizado; su actualización corresponde a T4.2 | 2.3 (D-3), 7.6 |
| Hacer que `INVALID_INPUT` y `CARD_NOT_FOUND` lleven `code` en el filtro global de `common/` | P5 lo exige. Hoy `ValidationError` produce `{ error }` sin `code`, y el `NotFoundError` del PR #27 también. Como el filtro es compartido, debe cambiarlo una sola persona | 4.5, 7.6 |
| Implementar el *guard* temporal de identificación (401) | P8. Lo hace David o Fredy; hay que asignarlo a uno solo | 3, 7.2, 10.3 |
| Implementar `findMembership` y los datos de prueba de membresía | Necesarios para el 403 (P13). Responsable: Silvana (ampliación de T1.2) | 7.2, 9.1, 10.1 |
| Usar `findMembership` en `BoardController` y probar 401, 403 y 200 en Postman | P8 y P13. Responsable: Fredy (T3.2) | 7.2, 10.3 |
| Implementar la lectura del árbol y el cálculo de `pendingChildrenCount` | P4. Responsable: Hare, coordinando con Silvana (repositorio) y Fredy (ruta `GET`) | 6, 10.1 |

*Las responsabilidades de las cinco últimas filas forman parte de las decisiones P4, P8 y P13. Las demás acciones no tienen responsable asignado en este documento.*

### 11.5 Decisiones cerradas

| ID | Decisión | Sección |
|---|---|---|
| P1 | `BLOCKED` con HTTP 200 y `{ "outcome": "BLOCKED", "pendingCount": n }`; se descarta 409/422 | 7.6 |
| P6 y OQ-5 (en este contrato) | Regla de `position`: entero de 1 a 2 147 483 647; se guarda el valor recibido sin reacomodar otras tarjetas | 7.3 |
| — | El conteo del árbol se llama `pendingChildrenCount`; `pendingCount` queda solo en `MoveCardResponse` | 4.2 |
| — | Convención temporal para elegir `position` al cerrar una tarjeta | 7.4 |
| — | `MoveResult` no cambia; `BoardController` construye la respuesta a partir de él | 7.8 (D1 §3.2 y §3.3) |
| P2 (movimiento) | `PATCH /api/teams/{teamId}/cards/{cardId}/move`; método confirmado por el responsable de T3.2 | 2.3 (D-4), 7.1 |
| P10 | La revisora aprueba T3.1; David, Fredy y Silvana se consultan en los puntos que afectan a sus tickets | 0, 12.1 |
| — | `CARD_NOT_FOUND` se traduce a 404 en la capa HTTP, con el filtro global o con el controlador | 7.6 |
| P4 | `pendingChildrenCount`: el repositorio lee todas las tarjetas del equipo, el servicio calcula el conteo con `CompletionRule.countPending` y el controlador arma `CardNode`. Lo implementa Hare | 4.2, 6.2, 10.1 |
| P5 | Formato de error `{ "code": "...", "error": "..." }`, con `error` como descripción técnica que no se muestra al usuario | 4.5, 8 |
| P8 | Sin identificación válida, 401 con `UNAUTHENTICATED`. Mecanismo temporal para este incremento: tokens de desarrollo en `Authorization: Bearer <token>`, configurados en `DEV_AUTH_TOKENS` | 3, 4.6, 7.2 |
| P13 | 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED`. La membresía se comprueba en el controlador, después de validar | 4.6, 7.2, 8 |
| P2 (consulta del árbol) | `GET /api/teams/{teamId}/cards`, con `teamId` en la ruta | 2.3 (D-1, D-4), 6.1 |
| P3 | Respuesta del árbol: lista plana sin envoltorio, con todas las tarjetas del equipo | 4.2, 6.2, 6.3 |
| P14 | Orden de los nodos: `column` (`TO_DO`, `IN_PROGRESS`, `DONE`), luego `position`, luego `id` | 6.4, 7.3, 7.4 |
| P11 | Ubicación `docs/design/03_Contratos_JSON_RF-ARB-07.md` | 0 |

*Los identificadores P7 y P12 se usaron durante la redacción y no aparecen en el documento: P7 (mover a la misma columna) se trata como OQ-2, y P12 (correspondencia entre `MoveResult` y la respuesta) quedó resuelta siguiendo D1, en la fila de `MoveResult` de esta tabla.*

*Todas las decisiones de esta tabla están aprobadas: P4, P5, P8 y P13 de forma expresa, y el resto con la aprobación del documento por la revisora (12/12/2026; Sección 12.1).*

### 11.6 Seguimiento del evento en tiempo real **[Propuesta P9]**

**El requisito sigue vigente.** Este documento no lo elimina ni lo descarta: define contratos HTTP de petición y respuesta, y el evento es un aviso que el servidor envía por WebSocket. Lo que sigue es una propuesta inicial para definirlo e implementarlo, con sus detalles pendientes identificados.

**Requisitos expresos** (texto literal)

| Requisito | Origen | Texto |
|---|---|---|
| RF-ARB-07 §4.3, paso 5 del flujo principal | `docs/requerimientos/RF-ARB-07.md` | "El sistema muestra el cambio a los demás miembros que tengan el tablero abierto." |
| RF-KAN-05 · Propagación en tiempo real del tablero (Must) | `docs/requerimientos/srs/rf-kanban.md` | "El sistema debe reflejar cualquier creación, movimiento, edición o eliminación de tarjeta en los tableros de los demás miembros que lo tengan abierto, sin que recarguen. El tiempo máximo lo fija `RNF-REN-02`." |
| RNF-REN-02 · Latencia de cambios del tablero (Must) | `docs/requerimientos/srs/rnf.md` | "El sistema debe reflejar un cambio del tablero (crear, mover, editar, eliminar tarjeta) en los demás clientes conectados en un tiempo máximo de 1 segundo, en red local, en al menos el 95 % de los casos." |
| RF-ARB-07 §2, Dependencies | `docs/requerimientos/RF-ARB-07.md` | "`RF-KAN-05` y `RNF-REN-02`: la devolución de la tarjeta a su columna debe verse en los demás clientes." |
| RF-ARB-07 §2, Risks | `docs/requerimientos/RF-ARB-07.md` | Riesgo "La tarjeta rechazada queda visualmente en *Hecho* en otros clientes", con la mitigación "Propagar el rechazo según `RNF-REN-02` / `RF-KAN-05`" |

**Cómo lo resuelve el diseño** (D1 y D2; no son requisitos)

| Fuente | Qué establece |
|---|---|
| D2 §3.1, postcondiciones y efectos secundarios | El evento "tarjeta movida" se envía solo cuando el resultado es `MOVED`; con `BLOCKED` no se envía ninguno |
| D1 §3.3 y §3.4 (línea 8 de `requestMoveCard`) | `BoardController` avisa a los demás clientes del equipo solo cuando `isMoved()`; el servicio no emite eventos |
| D2 A-3 | Una sola instancia del servidor, con Socket.IO y conexiones por tablero en memoria |
| D2 A-5 | Mientras espera la respuesta, solo el cliente que arrastró mueve la tarjeta de forma visual; los demás cambian solo al recibir el evento. "Por eso un movimiento rechazado no necesita avisarse a los demás" |

**Diferencia entre RF-ARB-07 y D2 sobre el rechazo.** RF-ARB-07 pide que la devolución de la tarjeta "se vea" en los demás clientes y propone "propagar el rechazo". D2 no envía ningún evento con `BLOCKED`. D2 A-5 lo justifica así: los demás clientes nunca vieron la tarjeta en *Hecho*, así que no hay nada que devolver. Este contrato sigue a D2 (criterio V-2) y **no lo da por resuelto**. La lectura de D2 cumple el objetivo del riesgo (que ningún cliente muestre la tarjeta en *Hecho*) sin un evento de rechazo, pero se aparta de la mitigación literal de RF-ARB-07. Hay que confirmarlo con la revisora y, si se acepta, registrarlo en RF-ARB-07 o en D2.

**Propuesta inicial**

| Aspecto | Propuesta | Respaldo o motivo |
|---|---|---|
| Qué cambios producen un evento | Un movimiento con resultado `MOVED`, incluido el cierre (mover a `DONE`). `BLOCKED` y los fallos (400, 401, 403, 404, 500) no producen eventos | D2 §3.1; D2 A-5; D1 §3.4 |
| Otros cambios del tablero | RF-KAN-05 y RNF-REN-02 **sí** incluyen crear, editar y eliminar tarjetas. Esas operaciones quedan fuera de RF-ARB-07 y de este contrato (Sección 1); cada una tendrá que definir su propio evento cuando exista | Sección 1; RF-KAN-05 |
| Información general del evento | Identificación del equipo (`teamId`) y de la tarjeta (`cardId`), y sus nuevos `column` y `position`, que son los únicos datos que cambia un movimiento | D2 §3.1, invariante I-2 |
| Quién lo recibe | Los demás miembros del equipo `teamId` que tengan el tablero abierto. Nunca los clientes de otros equipos | D2 §3.1; RN-01 |
| Cuándo se envía | Después de que el movimiento queda guardado, nunca antes | D2 §3.1 (postcondición de `MOVED`: "el cambio persiste") |

**Detalles pendientes**

| Pendiente | Opciones o pregunta |
|---|---|
| Nombre del evento y formato exacto del mensaje | Depende del canal de eventos (D2 A-3); se fija al definir el contrato del evento |
| Actualización del padre | Mover una subtarea dentro o fuera de `DONE` cambia el `pendingChildrenCount` de su padre (Sección 5.4). Opciones: (a) el evento incluye el conteo actualizado del padre; (b) los clientes vuelven a leer el árbol al recibir el evento; (c) cada cliente lo recalcula con su copia del árbol. Depende de P4 |
| Cliente que hizo el movimiento | D2 habla de "los demás clientes". El cliente de origen ya tiene la respuesta HTTP, así que no necesita el evento; falta confirmar que no lo recibe |
| Identidad del autor, orden de los eventos y reconexión | No los define ninguna fuente |
| Autenticación del canal | Depende de OQ-1, igual que la sesión HTTP |

**Criterios de verificación propuestos**

| ID | Escenario | Resultado esperado |
|---|---|---|
| V-1 | Dos miembros del mismo equipo con el tablero abierto, en red local; el primero mueve una tarjeta y recibe `MOVED` | El tablero del segundo muestra la nueva columna y posición sin recargar, en máximo 1 s en al menos el 95 % de los casos (RNF-REN-02; RF-KAN-05). RNF-REN-02 se verifica por análisis, midiendo una serie de movimientos con relojes sincronizados (`srs/rnf.md`) |
| V-2 | El primero intenta cerrar un padre con subtareas pendientes y recibe `BLOCKED` | El segundo no recibe ningún evento y su tablero nunca muestra el padre en `DONE` (D2 §3.1; A-5). Ver la diferencia con RF-ARB-07 descrita arriba |
| V-3 | Una petición falla con 400, 401, 403 o 404 | Nadie recibe un evento |
| V-4 | Un usuario de otro equipo tiene su tablero abierto | No recibe eventos del equipo `teamId` (RN-01) |
| V-5 | El evento llega a un cliente y este vuelve a leer el árbol | La lectura muestra el mismo estado que el evento (el cambio ya estaba guardado) |

**Estado y responsable**

- **Estado del código:** el backend de `main` no tiene dependencias de WebSocket **[Código]**.
- **Responsable: por asignar.** D1 §3.3 asigna el aviso a `BoardController`, pero ningún ticket del sprint lo incluye. Hay que crear un ticket o asignarlo a uno existente.
- Mientras no se implemente, los criterios V-1 a V-5 no se pueden verificar, y el paso 5 de RF-ARB-07 §4.3 queda sin cumplir en este incremento.

---

## 12. Registro de aprobaciones y cambios

### 12.1 Aprobación

| Integrante | Papel en T3.1 | Estado | Fecha |
|---|---|---|---|
| Hare Zeiyiukuin Atehortua Rincon | Autor y responsable | — | — |
| Deisy Viviana Lara Sisa | Revisora. Su aprobación cierra T3.1 | **Aprobado** | 12/12/2026 |

*T3.1 queda aprobado con la aprobación de la revisora. Aprobó de forma expresa P4 (reparto entre capas del cálculo de `pendingChildrenCount`, que implementa Hare), P5 (formato de error), P8 con el mecanismo temporal de tokens de desarrollo y P13 (códigos 400 y 403), y aprobó el documento completo, incluidas las propuestas D-1 a D-5 de la Sección 2.3. Lo comunicó el autor el 12/12/2026. Para que conste en el repositorio, la revisora debe registrar la aprobación en el PR #33.*

**Consultas puntuales.** Estos integrantes pueden revisar los puntos que afectan a sus tickets. Su opinión se tiene en cuenta, pero su aprobación no es un requisito para cerrar T3.1.

| Integrante | Tickets | Puntos que conviene consultarle | Estado |
|---|---|---|---|
| Silvana Ramirez Ardila | T1.1, T1.2 | Lectura del árbol desde la persistencia (Sección 2.3, D-1; Sección 10.1); integridad de `padre_id` y dependencia de RN-06 y RN-11 (Sección 6.3); atomicidad y transacciones en `DbService` (Sección 7.5). El `CHECK (posicion >= 1)`, el `DEFAULT 1` y la ausencia de `UNIQUE` ya están en `main` (PR #34) | Sugerida |
| David Esteban Raigosa Socha | T2.1, T2.2 | Formas de traducir `CARD_NOT_FOUND` y diferencia de formato con `NotFoundError` (Secciones 4.5 y 7.6); correspondencia con `MoveResult` (Sección 7.8); aceptación temporal del riesgo de atomicidad (Sección 7.5) | Sugerida |
| Fredy Humberto Garzon Salgado | T3.2, T4.2 | Rutas y prefijo del controlador (Sección 2.3, D-4); respuestas del movimiento (Sección 7.6); identificación temporal y comprobación de membresía (Secciones 3, 7.2 y 10.3); evento en tiempo real (Sección 11.6) | Sugerida |

### 12.2 Historial de versiones

| Versión | Cambios |
|---|---|
| v0.1 | Borrador inicial |
| v0.2 | Ajustes de la revisión del PR de T3.1: `BLOCKED` con HTTP 200 y nota sobre las fuentes desactualizadas; `pendingChildrenCount` en el árbol; desacople del código sin fusionar; regla de `position`; convención temporal de cierre; tabla de estado por sección |
| v0.3 | Secciones 8 a 12. En la Sección 0, eliminación del hash de `main` y paso de todas las secciones a Candidata |
| v0.4 | Revisión del PR #33: autor Hare y revisora Deisy; Jira `SLAC-7`; movimiento con `PATCH`; nueva Sección 2.3 con las diferencias con D1 y D2 y sus propuestas (D-1 a D-5); dos formas válidas de traducir `CARD_NOT_FOUND` sin que el servicio conozca HTTP (Sección 7.6); `titulo` y `posicion` confirmados con el esquema de `main`; seguimiento del evento en tiempo real (Sección 11.6); aprobación por la revisora, con consultas puntuales (Sección 12.1) |
| v0.5 | Contraste con `main` en `0fdef20`. **Fuentes:** esquema SQL (PR #30 y PR #34), `PgCardRepository` (PR #36), `db_service.ts`, ADR 0004 (Propuesto), RF-KAN-05 y RNF-REN-02; tabla de estado de los PR, que distingue `main` de los PR abiertos #27 y #35 (Sección 2.1). **`position`:** se corrige la afirmación de que `main` tenía `DEFAULT 0` sin `CHECK`; ahora tiene `DEFAULT 1` y `CHECK (posicion >= 1)`. También se explica por qué la validación de la API sigue siendo necesaria (D-2, 4.2, 4.3, 7.3, 10.1, 11.3). **Columnas:** la traducción implementada en `PgCardRepository` se cita como **[Código]** (Secciones 3 y 10.1). **Árbol:** `PgCardRepository` no cubre la lectura del árbol ni el cálculo de `pendingChildrenCount`; se separan el contrato, la consulta y el cálculo (4.2, 10.1). **`parentId`:** la Sección 6.3 distingue lo que garantiza la base (clave foránea y `CHECK`) de lo que depende de RN-06 y RN-11. **Atomicidad:** se describen la condición exigida, el mecanismo disponible, la limitación y la aceptación del riesgo pendiente de confirmar (7.5, 7.9, 10.1, 11.2, 11.3). **Errores:** se compara lo implementado (`ValidationError`, `NotFoundError` del PR #27, `HttpException`, 500) con el formato propuesto, y se registra el estado de 401 y 403 (4.5, 4.6, 7.6, 8.2). **P11** vuelve a estar pendiente. **OQ:** estado y responsable de confirmar cada una; se añade OQ-10 (11.2). **Evento en tiempo real:** citas literales de los requisitos, corrección del alcance de RF-KAN-05 y diferencia entre RF-ARB-07 y D2 sobre el rechazo (11.6). No cambian las decisiones de la v0.4 ni los ejemplos JSON |
| v0.6 | Decisiones aprobadas por la revisora. **P5:** el formato `{ code, error }` deja de ser propuesta; la tabla de la Sección 4.5 pasa a listar cambios obligatorios en la implementación, y el filtro global debe añadir `code` (4.5, 8, 11.4). **P13:** 400 para `INVALID_INPUT` y 403 para `ACCESS_DENIED`, con su justificación (4.6). **P8:** 401 `UNAUTHENTICATED` y mecanismo temporal de tokens de desarrollo en `Authorization: Bearer <token>` (`DEV_AUTH_TOKENS`, solo en desarrollo); la membresía se comprueba en el controlador después de validar, no en el *guard* (3, 4.6, 7.2, 8, 9). **P4:** el repositorio lee, el servicio calcula `pendingChildrenCount` con `CompletionRule` y el controlador arma `CardNode`, con un tipo de fila propio en lugar de ampliar `Card`; lo implementa Hare (4.2, 10.1). **Reparto** de las piezas de P4, P8 y P13 (10.1, 10.3, 11.4). Nueva marca **[Decisión Pn]**. **D-5** queda cerrada. OQ-1 queda abierta solo para el login definitivo. **Documento aprobado por la revisora:** todas las secciones pasan a Aprobada y P2, P3, P11 y P14 se cierran; solo P9 queda como seguimiento fuera del contrato (0, 11, 12.1). No cambian los ejemplos JSON |

*Las fechas de cada versión se registran al publicar el documento.*
