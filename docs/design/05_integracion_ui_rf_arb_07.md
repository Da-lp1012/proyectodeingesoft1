# Slackless — Integración de la interfaz con la API de RF-ARB-07 (T5.2)

## 0. Metadatos

|                         |                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------|
| **Ticket**              | T5.2 — Integrar la lógica de API en los componentes visuales y recolectar evidencias E2E (CU-19 / RN-12) |
| **Autora**              | Deisy Viviana Lara Sisa, responsable de T5.2 |
| **Frente**              | F4 y F5 (Frontend Lógica) |
| **Revisora**            | Silvana Ramirez Ardila. Su aprobación en el Pull Request cierra T5.2 |
| **Depende de**          | T3.2 (endpoints del árbol), T4.2 (componentes con props), T5.1 (`api.ts`), ADR 0007 (guard y tokens de desarrollo) |
| **Bloquea a**           | El cierre de la entrega semanal de RF-ARB-07 |
| **Estado**              | Candidato, pendiente de revisión |
| **Ubicación**           | `docs/design/05_integracion_ui_rf_arb_07.md` |
| **Documentos hermanos** | `03_Contratos_JSON_RF-ARB-07.md` (contrato), `04_Cliente_HTTP_y_Mensajes_RF-ARB-07.md` (cliente HTTP, T5.1), `06_pruebas_e2e_rf_arb_07.md` (pruebas paso a paso) |

**Estado por sección**

| Sección | Estado | Contenido |
|---|---|---|
| 1. Alcance | Candidato | Qué integra T5.2 y qué queda fuera |
| 2. Fuentes y trazabilidad | Candidato | Fuentes del repositorio y su orden de prevalencia |
| 3. Convenciones | Candidato | Nomenclatura, idioma, rutas |
| 4. Arquitectura de la integración | Candidato | Piezas de T5.2 y recorrido del flujo por las capas |
| 5. Trazabilidad del flujo (interfaz → base) | Candidato | Por dónde pasa cada operación, capa por capa |
| 6. Decisiones de T5.2 | Candidato | Posición (§7.4), re-fetch del árbol, token, `teamId`, evento de movimiento |
| 7. Archivos que toca T5.2 | Candidato | Qué agrega T5.2 y dónde |
| 8. Componentes simulados o parciales | Candidato | Declaración honesta de lo que no es definitivo (Entrega 2 §8.3) |
| 9. Riesgos | Candidato | Riesgos de la integración |
| 10. Preguntas abiertas / pendientes | Candidato | Lo que queda por ejecutar |
| 11. Guía de defensa | Candidato | Por archivo: qué hace, por qué, cómo se prueba y preguntas de examen |
| 12. Auditoría (Entrega 2) | Candidato | Pruebas por responsabilidad, docs de API, enlaces, README |
| 13. Aprobaciones | Candidato | Registro de revisión |

---

## 1. Alcance

**Incluye:**
- Conectar el cliente HTTP de T5.1 (`src/frontend/src/api.ts`: `fetchTree`, `moveCard`) con los componentes del árbol (`src/frontend/src/card_tree/`), contra el backend de RF-ARB-07.
- El estado de React que el contrato (§10.4) y T5.1 (§7) dejan a la interfaz: carga (`isLoading`), error (`errorMessage`), re-fetch tras un movimiento o un fallo, y la convención de posición al cerrar/mover (contrato §7.4).
- Montar el árbol en la aplicación real (`app.tsx`), para la demostración integrada (Entrega 2 §8.3).
- Demostrar el flujo E2E en vivo siguiendo el documento de pruebas `06` (se decidió presentación en vivo, sin capturas).

**No incluye** (fuera del alcance del contrato de T5.2 y de la Entrega 2):
- El aviso en tiempo real a otros miembros (P9, RNF-REN-02, RF-KAN-05).
- El login real (OQ-1): se usa el mecanismo temporal de tokens del ADR 0007.
- OQ-3 (padre en `DONE` con subtareas pendientes): el contrato solo lo representa.
- Escribir pruebas de backend, la colección de Postman o el OpenAPI: T5.2 solo audita e informa (§12).
- `tree_mock.ts`: la integración es contra el backend real.

---

## 2. Fuentes y trazabilidad

Orden de prevalencia usado:
1. Diseño 1 y 2 (`01_Architectural_and_Detailed_Design.md`, `02_Interaction_and_Data_Design.md`).
2. `docs/requerimientos/RF-ARB-07.md` (incluye CU-19 en §4.3).
3. Requisitos y reglas de negocio (RN-12, RNF-USA-04), casos de uso (CU-19).
4. ADR 0007 (tokens de desarrollo) y 0003 (validación en servidor).
5. Contrato T3.1 v0.6 (`03_...`): §3, §4, §5, §6, §7 (en especial §7.4), §8, §9.
6. Documento de T5.1 (`04_...`).
7. El código.

| Fuente | Uso en T5.2 |
|---|---|
| Contrato §7.4 | Convención de posición al cerrar/mover |
| Contrato §8.3 | Reglas de interpretación del cliente (implementadas en `api.ts`) |
| Contrato §9 | Casos verificables (base del documento de pruebas `06`) |
| D2 §1.1 | Qué muestra la interfaz en cada resultado; la tarjeta vuelve ante bloqueo o error |
| Contrato §5.3, D2 §3.2 | RN-12 solo al mover a `DONE` |
| RF-ARB-07 §4.3 | Flujo principal de CU-19 (criterio defendido) |
| ADR 0007 | Identificación temporal con token en `Authorization`; guard y datos de prueba |
| RNF-USA-04 | El texto técnico `error` no se muestra; el cliente decide por `code` |

---

## 3. Convenciones

| Aspecto | Regla | Respaldo |
|---|---|---|
| Nombres de archivo | `snake_case` (`use_card_tree.ts`, `card_tree_board.tsx`) | ADR 0004 |
| Tipos | `PascalCase` (`CardTreeState`, `CardTreeBoardProps`) | ADR 0004 |
| Funciones y variables | `camelCase` (`useCardTree`, `nextPosition`, `devTeamId`) | ADR 0004 |
| Idioma | Identificadores en inglés; comentarios y documentación en español | ADR 0004 |
| Rutas HTTP | Relativas con prefijo `/api`, vía el proxy de Vite | Contrato §3 |
| No secretos en código | El token y el `teamId` salen de variables `VITE_` del entorno, no del código | ADR 0007; T5.1 §8.3 |

---

## 4. Arquitectura de la integración

**Piezas que aporta T5.2 (frontend):**

| Archivo | Qué hace |
|---|---|
| `src/frontend/src/card_tree_integration/use_card_tree.ts` | Hook de React. Carga el árbol (`fetchTree`), cierra una tarjeta (`moveCard` a `DONE`) y la mueve a otra columna (`move`), aplicando la convención de posición §7.4 (`nextPosition`). Gestiona `isLoading`/`errorMessage` y el re-fetch del árbol. |
| `src/frontend/src/card_tree_integration/card_tree_board.tsx` | Contenedor que conecta el hook con `CardTreeView`. Es el único punto donde la interfaz del árbol habla con la API. |
| Cambio en `src/frontend/src/app.tsx` | Monta el tablero en la aplicación, leyendo el equipo de `VITE_DEV_TEAM_ID`. |

La vista del árbol (`card_tree/`) es de presentación: recibe `nodes`, `onCloseNode`, `onSelectNode`, `errorMessage` e `isLoading`, y no conoce la API. T5.2 le suministra esos datos y manejadores desde el contenedor. El movimiento a una columna distinta de `DONE` (caso "fuera de Hecho") no se añade dentro de la tarjeta: se dispara desde una **barra de acciones** propia de T5.2, encima del árbol, que actúa sobre la tarjeta seleccionada (`onSelectNode`). Así la tarjeta conserva su diseño original.

---

## 5. Trazabilidad del flujo (interfaz → base de datos)

El objetivo de esta sección es que se pueda **rastrear cada operación por todas las capas**. Dos operaciones: consultar el árbol y mover/cerrar una tarjeta.

### 5.1 Consultar el árbol (cargar el tablero)

```
Interfaz                 app.tsx monta <CardTreeBoard teamId=…>
   │  useCardTree(teamId) → reload()
   ▼
api.ts                   fetchTree(teamId)
   │  GET /api/teams/{teamId}/cards   (Authorization: Bearer <token>)
   ▼
Controlador (HTTP)       CardTreeController.getTree
   │  guard DevAuthGuard (401) → valida UUID (400) → findMembership (403)
   ▼
Servicio                 CardTreeService.getTree  (calcula pendingChildrenCount con CompletionRule, ordena §6.4)
   ▼
Repositorio              PgCardRepository.findTreeRowsByTeam(teamId)
   ▼
Base de datos            SELECT … FROM tarjetas WHERE equipo_id = $1
   ▲
   └── respuesta: lista de CardNode (200) → la vista dibuja el árbol
```

### 5.2 Mover / cerrar una tarjeta

```
Interfaz                 botón "Cerrar" (→ DONE) o "Mover a …" (→ TO_DO/IN_PROGRESS)
   │  useCardTree: close(cardId) / move(cardId, columna)
   │  calcula position con nextPosition(...) (convención §7.4)
   ▼
api.ts                   moveCard(teamId, cardId, { targetColumn, position })
   │  PATCH /api/teams/{teamId}/cards/{cardId}/move   (Authorization: Bearer <token>)
   ▼
Controlador (HTTP)       BoardController.moveCard
   │  guard (401) → valida entrada (400) → findMembership (403)
   ▼
Servicio                 CardMoveService.moveCard
   │  si destino = DONE → lee subtareas directas → CompletionRule.countPending
   │     pending ≥ 1 → MoveResult.blocked(n)   |   pending = 0 → updateColumn
   │  si destino ≠ DONE → updateColumn (sin leer subtareas)
   ▼
Repositorio              PgCardRepository.findDirectSubtasks / updateColumn
   ▼
Base de datos            SELECT subtareas… / UPDATE tarjetas SET columna, posicion WHERE id=$1
   ▲
   └── respuesta 200:  { outcome: MOVED|BLOCKED, pendingCount }
         MOVED  → la tarjeta queda en destino
         BLOCKED→ la tarjeta vuelve; la interfaz muestra "Tiene n subtareas pendientes"
         error  → la tarjeta vuelve; mensaje de usuario según el código
   └── en todos los casos, la interfaz vuelve a pedir el árbol (decisión §6)
```

Cada resultado (`MOVED`, `BLOCKED`, error) corresponde a D2 §1.1 y al contrato §4.4 y §8.3. El texto que ve el usuario lo arma `api.ts` (T5.1); nunca se muestra el texto técnico `error` del servidor (RNF-USA-04).

### 5.3 Matriz de trazabilidad (Entrega 2 §8.5)

Cada criterio se puede rastrear por todas las capas: componente de interfaz → función de `api.ts` → controlador → servicio → repositorio/SQL, con las pruebas que lo cubren. La columna "Cómo se verifica" indica el caso del documento de pruebas `06` que lo demuestra en vivo.

| Criterio | Interfaz | `api.ts` | Controlador | Servicio | Repositorio / SQL | Pruebas | Cómo se verifica |
|---|---|---|---|---|---|---|---|
| Cargar árbol | `card_tree_view.tsx` + `card_tree_board.tsx` | `fetchTree` | `card_tree_controller.ts` → `GET .../cards` | `card_tree_service.ts` (calcula `pendingChildrenCount`, ordena) | `pg_card_repository.findTreeRowsByTeam` · `tarjetas` | `card_tree_service.test.ts` | `06` Caso A |
| AC-ARB-07.1 (bloqueo) | barra / botón "Cerrar" | `moveCard` | `board_controller.ts` → `PATCH .../move` | `card_move_service.ts` + `completion_rule.ts` | `updateColumn` / `findDirectSubtasks` · `tarjetas` | `card_move_service.test.ts`, `completion_rule.test.ts`, `board_controller.test.ts` | `06` Caso B |
| AC-ARB-07.2 (éxito, flujo principal) | barra / botón "Cerrar" | `moveCard` | `board_controller.ts` | `card_move_service.ts` | `updateColumn` · `tarjetas` | idem | `06` Caso C |
| AC-ARB-07.3 (varias pendientes) | barra / botón "Cerrar" | `moveCard` | `board_controller.ts` | `completion_rule.ts` | `findDirectSubtasks` · `tarjetas` | idem | `06` Caso D |
| Fuera de Hecho | barra "Mover a …" (`card_tree_board.tsx`) | `moveCard` | `board_controller.ts` | `card_move_service.ts` | `updateColumn` · `tarjetas` | idem | `06` Caso E |
| 401 sin sesión | mensaje de `errorMessage` | `fetchTree`/`moveCard` | `dev_auth_guard.ts` (guard) | — | — | `dev_auth_guard.test.ts` | `06` Caso F |
| 403 no miembro | mensaje de `errorMessage` | `moveCard` | `board_controller.ts` + `findMembership` | — | `pg_membership_repository` · `membresias` | `board_controller.test.ts` | `06` Caso G |
| 404 inexistente | mensaje de `errorMessage` | `moveCard` | `board_controller.ts` | `card_move_service.ts` | `findById` · `tarjetas` | `board_controller.test.ts` | `06` Caso H |

---

## 6. Decisiones de T5.2

| ID | Decisión | Justificación | Fuente |
|---|---|---|---|
| T5.2-D1 | **Posición al cerrar/mover:** `position = 1 + la mayor posición de la columna destino en la última respuesta del árbol, sin contar la propia tarjeta; 1 si no hay ninguna.** Implementado en `nextPosition`. | Es la convención del contrato; la interfaz y las evidencias envían la misma petición. | Contrato §7.4 |
| T5.2-D2 | **Volver a pedir el árbol tras un movimiento (MOVED, BLOCKED o error) y tras un fallo de red.** | El contrato no define cómo se actualiza el cliente (§5.4; T5.1 §5). Recargar deja la vista fiel al estado real de la base y mantiene `pendingChildrenCount` al día; ante un rechazo, devuelve la tarjeta a su columna. Coste: un GET extra por acción, aceptable para árboles pequeños (D2 §2.2). | Decisión de T5.2 (el contrato lo deja abierto) |
| T5.2-D3 | **Token desde `VITE_DEV_AUTH_TOKEN`; `teamId` desde `VITE_DEV_TEAM_ID`.** No se versionan; si faltan, no se envía la cabecera (→ 401) o no se monta el tablero. | Coherente con ADR 0007 y T5.1 §8.3: el token nunca va en el código. | ADR 0007; T5.1 §8.3 |
| T5.2-D4 | **Barra de acciones** propia de T5.2 (fuera de la tarjeta), con "Cerrar (a Hecho)", "Mover a Por hacer" y "Mover a En progreso", que actúa sobre la tarjeta seleccionada en el tablero. | El contrato pide probar el caso "fuera de Hecho" (§9.7), donde RN-12 no se aplica. Se pone fuera de la tarjeta para no modificar el componente de presentación ni romper su tamaño fijo. | Contrato §9.7; D2 §3.2 |
| T5.2-D5 | **Montar el árbol en `app.tsx`** (aplicación real). | La demostración integrada de la Entrega 2 (§8.3) exige componentes reales en la aplicación. | Entrega 2 §8.3 |

---

## 7. Archivos que toca T5.2

T5.2 es frontend lógico. Agrega la capa de integración y la conecta a la interfaz existente.

| Archivo | Qué agrega T5.2 | Qué no se toca |
|---|---|---|
| `src/frontend/src/card_tree_integration/use_card_tree.ts` | **Nuevo.** Hook de integración (carga, cierre, movimiento, estados, re-fetch, posición §7.4). | — |
| `src/frontend/src/card_tree_integration/card_tree_board.tsx` | **Nuevo.** Contenedor que une el hook con `CardTreeView` y añade la barra de acciones. | — |
| `src/frontend/src/app.tsx` | Monta `<CardTreeBoard>` leyendo `VITE_DEV_TEAM_ID`. | El resto de la página |
| `src/frontend/src/styles.css` | Clases nuevas con prefijo `t52-` para la barra de acciones. | Las clases de la maqueta del árbol |
| `src/frontend/src/card_tree/card_tree_view.tsx` | Consume las props de presentación (`onCloseNode`, `errorMessage`, `isLoading`) y usa `onSelectNode` para saber la tarjeta seleccionada. | La lógica de presentación del árbol |

> La interfaz entre la presentación del árbol y la lógica de integración son las props de la vista: `onCloseNode`, `errorMessage`, `isLoading` (de T4.2) y `onSelectNode` (notifica la selección del tablero). T5.2 las consume desde su contenedor; su definición vive en el componente de presentación. El movimiento no se añade dentro de la tarjeta: va en la barra de acciones de T5.2.

---

## 8. Componentes simulados o parciales (Entrega 2 §8.3)

Declaración honesta: cada evidencia se evalúa por lo que realmente demuestra. Lo siguiente **no** es definitivo en este incremento y debe tenerse en cuenta al mirar las evidencias.

| Componente | Estado | Qué implica en la evidencia |
|---|---|---|
| **Autenticación (ADR 0007)** | **Simulada / temporal.** No hay login real (OQ-1): se usan tokens de desarrollo que el servidor mapea a usuarios de prueba (ana, luis) mediante la variable `DEV_AUTH_TOKENS`. | El 401 y el 403 se demuestran con tokens de desarrollo, no con credenciales reales. El flujo de sesión definitivo llegará con el Módulo Users. |
| **Aviso en tiempo real a otros miembros** (P9, RNF-REN-02, RF-KAN-05) | **No implementado** en este incremento. | La demostración no muestra el tablero de otro miembro actualizándose solo. Está fuera del alcance de T5.2. |
| **Atomicidad de RN-12 ante movimientos simultáneos** (OQ-4) | **Parcial.** La comprobación de la regla y el guardado no están garantizados como una sola operación atómica ante concurrencia. | Las pruebas son secuenciales (un usuario a la vez); no se prueban dos usuarios actuando al mismo tiempo. |
| **Datos del tablero** | Datos de **prueba** (árbol del contrato §9.1), no datos de producción. | El árbol que se ve es el sembrado para las evidencias; se restablece entre pruebas. |

El token y el `teamId` se declaran como datos de desarrollo: durante la demostración en vivo, el token se mantiene abreviado u oculto (no es una credencial real, pero se trata con el cuidado del ADR 0007). No se exponen contraseñas.

---

## 9. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| El re-fetch añade un GET por acción | Bajo (árboles pequeños, D2 §2.2) | Aceptado; mantiene la vista fiel a la base sin que el cliente adivine el estado |
| El token `VITE_` queda visible en el JavaScript del navegador | Bajo (solo token de desarrollo) | ADR 0007: vale solo para desarrollo; nunca credenciales reales |
| La vista y la lógica evolucionan por separado | Bajo | La interfaz entre ambas son las props tipadas; un cambio de nombre se ajusta en un solo lugar |
| Concurrencia en RN-12 (OQ-4) | Medio | Declarado como componente parcial (§8); las pruebas son secuenciales |

---

## 10. Preguntas abiertas / pendientes de ejecutar

| ID | Pendiente | De quién depende |
|---|---|---|
| OQ-A | Ejecutar el entorno (levantar contenedores, cargar los datos de prueba, definir el `.env`) y correr la prueba E2E en el navegador | Responsable |
| OQ-B | Demostrar los casos del `06` en vivo durante la defensa (se decidió no recoger capturas) | Responsable |
| OQ-C | Estilo CSS del botón "Mover a …" (funciona sin él; es opcional) | Frente de componentes visuales |
| OQ-D | Aprobación del Pull Request | Revisora (Silvana) |

---

## 11. Guía de defensa (por archivo propio de T5.2)

### `use_card_tree.ts`
- **Qué hace:** hook que conecta el árbol con la API: carga, cierre, movimiento, estados y re-fetch.
- **Por qué así:** el estado vive en un hook reutilizable; la vista de presentación no conoce la API.
- **Cómo se prueba:** `npm run typecheck` y la prueba E2E del documento `06`.
- **Preguntas y respuestas:**
  1. *¿Por qué vuelves a pedir el árbol en vez de actualizarlo en memoria?* Porque el contrato no define cómo se actualiza el cliente y la respuesta de movimiento no informa el cambio de `pendingChildrenCount` de otras tarjetas (contrato §4.4, §5.4); recargar garantiza coherencia con la base.
  2. *¿Por qué `BLOCKED` no es un error?* Porque es HTTP 200: la petición fue válida y el servidor evaluó RN-12; el bloqueo es un resultado de negocio (contrato §4.4, §7.6).
  3. *¿De dónde sale la posición al cerrar?* De la convención §7.4: 1 + la mayor posición de la columna destino en la última lectura.

### `card_tree_board.tsx`
- **Qué hace:** contenedor que pasa a `CardTreeView` los datos y los manejadores conectados al hook.
- **Por qué así:** separa presentación de integración; es el único punto de contacto con la API.
- **Cómo se prueba:** se ve el árbol en `app.tsx`; la prueba E2E ejercita cerrar/mover.
- **Preguntas y respuestas:**
  1. *¿Por qué `CardNode` se pasa tal cual a la vista?* Porque `CardNode` cumple la forma que la vista espera (trae además `position`), así que es asignable sin conversión.
  2. *¿Cómo evita mostrar el texto técnico del servidor?* `api.ts` ya traduce `code` a un mensaje de usuario; el contenedor solo muestra `errorMessage`.
  3. *¿Qué pasa si el backend está caído?* `api.ts` devuelve `error` con el mensaje de conexión; la vista lo muestra y la tarjeta vuelve.

### Cambio en `app.tsx`
- **Qué hace:** monta el tablero en la aplicación, leyendo `teamId` del entorno.
- **Por qué así:** la defensa exige componentes reales; `app.tsx` es el punto de arranque.
- **Cómo se prueba:** abrir la app con `VITE_DEV_TEAM_ID` definido.
- **Preguntas y respuestas:**
  1. *¿Por qué el `teamId` no está en el código?* Porque no hay login (OQ-1); sale del entorno, como el token.
  2. *¿Qué se ve si no está la variable?* Un aviso para definirla; el tablero no se monta.
  3. *¿Se mantiene el resto de la página?* Sí; el cambio es aditivo.

---

## 12. Auditoría para la Entrega 2 (solo informar)

### 12.1 Pruebas por responsabilidad (mínimo del enunciado)

| Tipo | Mínimo exigido | Qué existe | Archivo |
|---|---|---|---|
| Servicio (unitaria, sin servidor ni base) | ≥ 1, con caso principal y rechazo | `card_move_service.test.ts`, `completion_rule.test.ts`, `card_tree_service.test.ts` | `src/backend/test/` |
| Controlador (unitaria, construcción de respuesta) | ≥ 1, éxito y rechazo | `board_controller.test.ts` | `src/backend/test/` |
| Persistencia (integración, base separada) | ≥ 2, estado guardado y una restricción | `pg_card_repository.persistence.test.ts` (2 pruebas: estado releído de Postgres + restricción CHECK de `columna`) | `src/backend/test/` |

> T5.2 no escribe estas pruebas (Entrega 2 §8.1); solo las audita. Las de persistencia las aportó el frente de repositorio (Silvana) y ya están en `main`; corren contra una base PostgreSQL de prueba (se saltan si no hay base, p. ej. en CI sin Postgres).

### 12.2 Documentación de la interfaz
- En `docs/postman/` hay dos colecciones de Postman: `RF-ARB-07_T3.2.postman_collection.json` (movimiento, `PATCH .../move`) y `RF-ARB-07_P4_GET_arbol.postman_collection.json` (consulta, `GET .../cards`), con método, entradas, autenticación y ejemplos de éxito y de rechazo. El contrato T3.1 (`03_...`) es la referencia de ambas rutas. No son de T5.2 (las aportó el frente de controlador).

### 12.3 Enlaces
- Los documentos de T5.2 referencian `03_...`, `04_...`, `06_...`, el ADR 0007, y los archivos SQL de datos de prueba y de `card_tree_integration/`. Todos existen en el repositorio.

### 12.4 README
- Texto propuesto para el README en el documento de pruebas `06` (sección "Para el README"). No se edita el README directamente: se entrega el texto para que el coordinador lo pegue.

---

## 13. Registro de aprobaciones

| Integrante | Papel | Estado | Fecha |
|---|---|---|---|
| Deisy Viviana Lara Sisa | Autora y responsable | — | 14/12/26 |
| Silvana Ramirez Ardila | Revisora. Su aprobación en el PR cierra T5.2 | Pendiente | — |
