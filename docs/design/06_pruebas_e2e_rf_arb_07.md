# Slackless — Pruebas de punta a punta de RF-ARB-07 (T5.2)

## 0. Metadatos

|                         |                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------|
| **Ticket**              | T5.2 — Evidencias E2E de RF-ARB-07 (CU-19 / RN-12) |
| **Autora**              | Deisy Viviana Lara Sisa |
| **Propósito**           | Documento único para probar en local que el flujo de RF-ARB-07 funciona de la interfaz a PostgreSQL: arranque del entorno, preparación de datos, casos **paso a paso** con las cinco capas (interfaz, red, servidor, base de datos, contraste), verificación rápida y resolución de problemas. |
| **Ubicación**           | `docs/design/06_pruebas_e2e_rf_arb_07.md` |
| **Relación**            | Acompaña a `05_integracion_ui_rf_arb_07.md` (integración; incluye la matriz de trazabilidad en §5.3). Casos basados en el contrato T3.1 §9. |
| **Entorno de los comandos** | Windows / **PowerShell** (es el que usa el equipo). En Linux/Mac, donde se usa `Get-Content archivo | ...` se puede usar `... < archivo`. |

**Cómo leer esta guía.** Los resultados marcados "esperado" son lo que debe observarse al ejecutar cada paso. La ejecución en navegador y base de datos la realiza la responsable (requiere Docker, PostgreSQL y un navegador). La demostración de los casos es **en vivo** (se decidió no recoger capturas).

**Índice:**
1. Requisitos
2. Variables de entorno
3. Arranque local (paso a paso)
4. Preparación de datos
5. Cómo interactuar con la interfaz y las cinco capas
6. Casos paso a paso (A–I)
7. Verificación rápida de la barra de acciones
8. Resolución de problemas
9. Para el README
10. Nota de estado

---

## 1. Requisitos y versiones

- **Docker Desktop** instalado y **en ejecución** (icono de la ballena activo; "Engine running"). Si `docker` falla con `...dockerDesktopLinuxEngine`, Docker no está arrancado: ábrelo y comprueba con `docker info`.
- **Node.js 22** y npm (para `typecheck`, `build` y tests fuera de Docker).
- Stack: React 19 + Vite 7 (frontend) · NestJS 11 / Node 22 (backend) · PostgreSQL 16 (`pg`, sin ORM) · Vitest + Supertest.

Verificación previa opcional (no E2E), desde `src/`:
```
cd backend  ; npm install ; npm run typecheck ; npm test
cd ..\frontend ; npm install ; npm run typecheck ; npm run build
```
Esperado: typecheck sin errores; suite del backend **76/76**; build del frontend sin errores.

---

## 2. Variables de entorno (qué definir y por qué)

Sin estas variables el flujo no funciona: sin token todo responde 401, y sin `teamId` no se monta el tablero (ADR 0007). **No van en el código**; se definen en el `.env` local, que no se versiona. Las variables `VITE_` las lee el contenedor `web` **al arrancar**: si las cambias, hay que recrear los contenedores (`down` + `up`), no basta recargar el navegador.

En `src/.env` (copiado de `.env.local.example`):
```
DB_HOST=db
DB_PORT=5432
DB_NAME=g2-team-4-db
DB_USER=g2_team_4_user
DB_PASSWORD=clave_local
API_PORT=3000
WEB_PORT=5173
# Integración RF-ARB-07 (T5.2):
DEV_AUTH_TOKENS=tok-ana-xxxx:11111111-1111-1111-1111-111111111111,tok-luis-xxxx:22222222-2222-2222-2222-222222222222
VITE_DEV_AUTH_TOKEN=tok-ana-xxxx
VITE_DEV_TEAM_ID=e0000000-0000-4000-8000-00000000000a
```
- `DEV_AUTH_TOKENS` (backend): mapea cada token a un usuario (ana, luis). El guard lo usa para 401/403.
- `VITE_DEV_AUTH_TOKEN` (frontend): el token que el navegador envía en `Authorization`. Por defecto ana (miembro del equipo A). Para 403 se cambia por luis; para 401, se deja vacío.
- `VITE_DEV_TEAM_ID` (frontend): el equipo cuyo árbol se muestra (equipo A del seed).

> En las capturas, oculta o abrevia el token (es un dato de desarrollo, ADR 0007).

---

## 3. Arranque local (paso a paso)

Se usa una base PostgreSQL **desechable** (no la base real del equipo). Desde `src/`, en PowerShell:

**Paso 1 — crear el `.env`:**
```
Copy-Item .env.local.example .env
```
(y revisa que tenga las tres variables de integración de la sección 2).

**Paso 2 — partir de cero y levantar la base primero** (evita que el `api` quede `unhealthy` por un timeout):
```
docker compose -f docker-compose.yml -f docker-compose.local-db.yml down
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d db
docker compose ps        # repite hasta ver  db ... (healthy)
```

**Paso 3 — levantar api y web:**
```
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d
docker compose ps        # esperado: los 3 servicios Up; api (healthy)
```

Estado correcto: `api: Up (healthy)`, `db: Up (healthy)`, `web: Up`.
Si `api` queda `(unhealthy)`: arrancó antes que la base. `docker compose restart api`, espera ~20 s y revisa; si persiste, repite el Paso 2.

App: http://localhost:5173 · API directa (misma máquina): http://localhost:3000/api/health

**Apagar:** `docker compose -f docker-compose.yml -f docker-compose.local-db.yml down` (conserva datos) o `down -v` (borra la base).

---

## 4. Preparación de datos

La API solo crea la tabla `items` al arrancar. El esquema y los datos de RF-ARB-07 se cargan a mano, con los contenedores arriba. En PowerShell (la redirección `<` de Linux no funciona; se usa `Get-Content ... | ...`), desde `src/`:
```
Get-Content backend/sql/001_rf_arb_07.sql -Raw            | docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db
Get-Content backend/sql/002_seed_dev_membresias.sql -Raw  | docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db
Get-Content backend/sql/003_seed_dev_arbol_rf_arb_07.sql -Raw | docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db
```
Esperado: `001` imprime `CREATE TABLE`/`CREATE INDEX`; `002` y `003` imprimen `INSERT 0 n` (o `INSERT 0 0` si ya estaban; son idempotentes).

Verifica (debe dar **9**):
```
docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db -t -c "SELECT count(*) FROM tarjetas WHERE equipo_id='e0000000-0000-4000-8000-00000000000a';"
```

**Antes de abrir el navegador, confirma que el `web` recibió las variables** (deben salir con valor, no vacías):
```
docker compose exec -T web sh -c 'echo TOKEN=[$VITE_DEV_AUTH_TOKEN] TEAM=[$VITE_DEV_TEAM_ID]'
# Esperado: TOKEN=[tok-ana-xxxx] TEAM=[e0000000-0000-4000-8000-00000000000a]
```
Si salen vacías, los contenedores son viejos: repite el Paso 2-3.

**Estado de partida (árbol del contrato §9.1, equipo A).** Los apodos (R1, R2, D1…) son solo de esta guía; en pantalla ves el **título**.

| Apodo | id (abreviado) | Título | Padre | columna (base) | column (API) | posicion |
|---|---|---|---|---|---|---|
| R1 | …101 | Entregar RF-ARB-07 | — | en_progreso | IN_PROGRESS | 1 |
| C1 | …102 | Tablas SQL | R1 | hecho | DONE | 1 |
| C2 | …103 | Contratos JSON | R1 | hecho | DONE | 2 |
| C3 | …104 | Revisión de diseño | R1 | hecho | DONE | 3 |
| C4 | …105 | Controlador | R1 | por_hacer | TO_DO | 1 |
| C5 | …106 | Cliente HTTP | R1 | en_progreso | IN_PROGRESS | 3 |
| N1 | …107 | Pruebas en Postman | C4 | por_hacer | TO_DO | 2 |
| R2 | …111 | Maqueta del árbol | — | en_progreso | IN_PROGRESS | 2 |
| D1 | …112 | Estilos de estados | R2 | en_progreso | IN_PROGRESS | 4 |

Pendientes directas: **R1 → 2** (C4, C5); **R2 → 1** (D1); C4 → 1 (N1). El id completo es `0d000000-0000-4000-8000-0000000001` + los dos últimos dígitos (p. ej. R2 = `0d000000-0000-4000-8000-000000000111`).

**Restablecer entre pruebas** (volver al estado de partida):
```
docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db -c "DELETE FROM tarjetas WHERE equipo_id='e0000000-0000-4000-8000-00000000000a';"
Get-Content backend/sql/003_seed_dev_arbol_rf_arb_07.sql -Raw | docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db
```

---

## 5. Cómo interactuar con la interfaz y las cinco capas

**Interacción:**
- **Seleccionar una tarjeta:** clic sobre ella en el tablero. La barra de acciones de arriba muestra "Tarjeta: <título> (<columna>)" y habilita sus botones.
- **Barra de acciones (T5.2):** "Cerrar (a Hecho)" (mover a DONE), "Mover a Por hacer", "Mover a En progreso". El botón de la columna actual aparece deshabilitado.
- **Botón "Cerrar" dentro de la tarjeta (de la maqueta):** hace lo mismo que "Cerrar (a Hecho)".
- **Pestaña Red:** F12 → "Red" (Network). Borra cualquier filtro y pulsa "Fetch/XHR". Las peticiones aparecen al ejecutar la acción (ábrela **antes** de pulsar).

**Las cinco capas que se revisan en cada caso:**
1. **Interfaz** — qué se ve y qué mensaje aparece.
2. **Red** — método, URL, cabecera `Authorization`, cuerpo enviado, estado HTTP y cuerpo de respuesta.
3. **Servidor** — qué clases recorre la petición (sin tocar su código).
4. **Base de datos** — la consulta SQL y su resultado antes/después.
5. **Contraste** — la misma operación por una petición directa (`curl.exe`), para ver que el servidor se comporta igual sin la interfaz.

> **PowerShell y `curl`:** en Windows PowerShell, `curl` es un alias de `Invoke-WebRequest` y **no** entiende los flags de estilo Unix (`-s -i -X -H -d`). Hay que usar **`curl.exe`** (el curl real de Windows, en `C:\Windows\System32\`), que sí los entiende. Además, en PowerShell el cuerpo JSON de `-d` se escribe entre comillas simples con las comillas internas escapadas: `-d '{\"targetColumn\":\"DONE\",\"position\":4}'`. Alternativa 100% nativa (sin curl): `Invoke-RestMethod` (ver sección 8).

**Consulta base (se reutiliza):**
```
docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db -c "SELECT titulo, columna, posicion FROM tarjetas WHERE id='<id>';"
```

---

## 6. Casos paso a paso

> Flujo principal defendido: **Caso C** (cerrar la subtarea y luego el padre). Rechazo defendido: **Caso B** (padre con subtarea pendiente). Los demás son evidencia adicional.

### Caso A — Cargar el árbol

**Objetivo:** el tablero carga con los datos reales de PostgreSQL.

**Paso 1.** Abre http://localhost:5173 (primera vez: Ctrl+Shift+R). Ten abierta la pestaña Red antes de recargar.

- **Interfaz (esperado):** bajo "Árbol de proyecto" se ven 9 tarjetas: R1 ("Entregar RF-ARB-07") y R2 ("Maqueta del árbol") como raíces; C1–C5 bajo R1; N1 bajo C4; D1 bajo R2. R1 marca 2 pendientes, R2 marca 1.
- **Red (esperado):** una petición
  - Método/URL: `GET /api/teams/e0000000-0000-4000-8000-00000000000a/cards`
  - `Authorization: Bearer tok-ana-xxxx`
  - Sin cuerpo de petición.
  - **Status: 200**
  - Respuesta: lista de **9** objetos `CardNode`, ordenados por columna (`TO_DO`, `IN_PROGRESS`, `DONE`), luego posición, luego id (contrato §6.4). R1 trae `pendingChildrenCount: 2`, R2 `1`.
- **Servidor (clases que recorre):** `CardTreeController.getTree` → `DevAuthGuard` (valida token, 401 si falta) → validación de UUID (400) → `findMembership` (403 si no es miembro) → `CardTreeService.getTree` → `PgCardRepository.findTreeRowsByTeam` → PostgreSQL. El `pendingChildrenCount` lo calcula el servicio con `CompletionRule` (no la base).
- **Base de datos (esperado):**
  ```
  SELECT count(*) FROM tarjetas WHERE equipo_id='e0000000-0000-4000-8000-00000000000a';  -- 9
  ```
- **Contraste:**
  ```
  curl.exe -s http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards -H "Authorization: Bearer tok-ana-xxxx"
  # Esperado: HTTP 200 con los 9 nodos; R1 pendingChildrenCount=2, R2=1.
  ```

**Técnico:** la lista llega **plana** (la jerarquía está en `parentId`); la interfaz reconstruye el árbol. El orden es determinista (contrato §6.4).

---

### Caso B — Cerrar R2 con su subtarea pendiente → BLOQUEO (AC-ARB-07.1, rechazo defendido)

**Objetivo:** RN-12 impide cerrar un padre con una subtarea directa fuera de Hecho.

**Paso 1 — estado inicial (base de datos):**
```
SELECT columna, posicion FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000111';
-- Esperado: en_progreso | 2   (R2)
```

**Paso 2 — acción (interfaz).** Clic en **"Maqueta del árbol"** (R2) para seleccionarla → en la barra pulsa **"Cerrar (a Hecho)"** (o el botón "Cerrar" de la tarjeta).
- **Interfaz (esperado):** R2 **no** se mueve a Hecho; aparece **"No se puede cerrar: tiene 1 subtarea pendiente. La tarjeta vuelve a su columna."**

**Paso 3 — qué viajó (red).** Abre la petición que termina en `/move`:
- Método/URL: `PATCH /api/teams/e0000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move`
- `Authorization: Bearer tok-ana-xxxx`
- Cuerpo enviado: `{"targetColumn":"DONE","position":4}`  (*`position = 4` por la convención §7.4: 1 + la mayor posición en DONE, que es 3*)
- **Status: 200**  (*BLOCKED no es error: es HTTP 200, contrato §4.4*)
- Respuesta: `{"outcome":"BLOCKED","pendingCount":1}`

**Paso 4 — qué hizo el servidor:** `BoardController.moveCard` → guard (ok) → validación (ok) → `findMembership` (ana sí es miembro) → `CardMoveService.moveCard` → destino `DONE` → lee subtareas directas (`findDirectSubtasks`) → `CompletionRule.countPending` cuenta **1** (D1 en progreso) → `MoveResult.blocked(1)`. **No** llama a `updateColumn`: no escribe nada.

**Paso 5 — verificar que no cambió (base de datos):**
```
SELECT columna, posicion FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000111';
-- Esperado: en_progreso | 2   (idéntico al paso 1: R2 NO cambió)
```

**Paso 6 — contraste directo:**
```
curl.exe -s -X PATCH http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move -H "Authorization: Bearer tok-ana-xxxx" -H "Content-Type: application/json" -d '{\"targetColumn\":\"DONE\",\"position\":4}'
# Esperado: {"outcome":"BLOCKED","pendingCount":1}
```
*Demuestra que la regla la aplica el servidor, no la interfaz (RNF-SEG-02).*

---

### Caso C — Cerrar la subtarea y luego el padre → ÉXITO (AC-ARB-07.2, flujo principal defendido)

**Objetivo:** tras poner la subtarea en Hecho, el padre sí se puede cerrar. Flujo principal de RF-ARB-07 §4.3.

**Paso 1 — cerrar la subtarea D1.** Selecciona **"Estilos de estados"** (D1, bajo "Maqueta del árbol") → **"Cerrar (a Hecho)"**.
- **Interfaz (esperado):** D1 pasa a Hecho. R2 no se mueve (RN-13: el padre no se mueve solo).
- **Red (esperado):** `PATCH .../cards/0d000000-0000-4000-8000-000000000112/move`, cuerpo `{"targetColumn":"DONE","position":4}`, **Status 200**, respuesta `{"outcome":"MOVED","pendingCount":0}`.
- **Servidor:** D1 no tiene subtareas → `CompletionRule` cuenta 0 → `updateColumn(D1, DONE, 4)` → `MoveResult.success()`.
- **Base de datos:**
  ```
  SELECT columna, posicion FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000112';
  -- Esperado: hecho | 4   (D1 sí cambió)
  ```

**Paso 2 — el árbol se recarga solo.** Tras el movimiento, la interfaz vuelve a pedir el árbol (decisión de T5.2). En Red verás un **nuevo `GET .../cards`**; R2 ya no marca pendientes. *La respuesta del movimiento no informa ese cambio de R2; por eso se recarga (contrato §4.4 y §5.4).*

**Paso 3 — cerrar el padre R2.** Selecciona **"Maqueta del árbol"** (R2) → **"Cerrar (a Hecho)"**.
- **Interfaz (esperado):** R2 pasa a Hecho, sin mensaje de bloqueo.
- **Red (esperado):** `PATCH .../cards/0d000000-0000-4000-8000-000000000111/move`, cuerpo `{"targetColumn":"DONE","position":5}` (en DONE la mayor posición es ahora 4 → 5), **Status 200**, respuesta `{"outcome":"MOVED","pendingCount":0}`.
- **Servidor:** R2 ya no tiene subtareas fuera de Hecho → `updateColumn(R2, DONE, 5)`.
- **Base de datos:**
  ```
  SELECT columna, posicion FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000111';
  -- Esperado: hecho | 5   (R2 sí cambió)
  ```

**Contraste:** las dos peticiones con `curl` devuelven `{"outcome":"MOVED","pendingCount":0}`.

*Comparación clave con el Caso B: aquí MOVED **sí escribe** en la base; en el Caso B, BLOCKED **no escribe**. Es la evidencia de RN-12.*

---

### Caso D — Cerrar R1 con 2 subtareas pendientes → BLOQUEO (AC-ARB-07.3)

**Objetivo:** el conteo cuenta solo subtareas directas (2), no la nieta.

**Paso 1 — base de datos (antes):**
```
SELECT columna FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000101';  -- en_progreso (R1)
```

**Paso 2 — acción.** Selecciona **"Entregar RF-ARB-07"** (R1) → **"Cerrar (a Hecho)"**.
- **Interfaz (esperado):** R1 vuelve; **"No se puede cerrar: tiene 2 subtareas pendientes. La tarjeta vuelve a su columna."**
- **Red (esperado):** `PATCH .../cards/0d000000-0000-4000-8000-000000000101/move`, cuerpo `{"targetColumn":"DONE","position":4}`, **Status 200**, respuesta `{"outcome":"BLOCKED","pendingCount":2}`.
- **Servidor:** cuenta subtareas **directas** fuera de Hecho: C4 (por_hacer) y C5 (en_progreso) = **2**. La nieta N1 (hija de C4) **no** se cuenta (contrato §7.5).

**Paso 3 — base de datos (después, sin cambios):**
```
SELECT columna FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000101';  -- en_progreso (R1 NO cambió)
```

**Contraste:**
```
curl.exe -s -X PATCH http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000101/move -H "Authorization: Bearer tok-ana-xxxx" -H "Content-Type: application/json" -d '{\"targetColumn\":\"DONE\",\"position\":4}'
# Esperado: {"outcome":"BLOCKED","pendingCount":2}
```

---

### Caso E — Mover R1 a una columna distinta de Hecho → se permite (contrato §9.7)

**Objetivo:** RN-12 solo aplica al mover a DONE; a otras columnas se mueve aunque tenga pendientes.

**Paso 1 — acción.** Selecciona **"Entregar RF-ARB-07"** (R1) → en la barra pulsa **"Mover a Por hacer"**.
- **Interfaz (esperado):** R1 pasa a Por hacer, aunque siga teniendo subtareas pendientes.
- **Red (esperado):** `PATCH .../cards/0d000000-0000-4000-8000-000000000101/move`, cuerpo `{"targetColumn":"TO_DO","position":3}` (en TO_DO están C4=1 y N1=2 → 3), **Status 200**, respuesta `{"outcome":"MOVED","pendingCount":0}`.
- **Servidor:** destino ≠ DONE → **no** lee subtareas (D2 §3.2) → `updateColumn(R1, TO_DO, 3)`.
- **Base de datos:**
  ```
  SELECT columna, posicion FROM tarjetas WHERE id='0d000000-0000-4000-8000-000000000101';
  -- Esperado: por_hacer | 3
  ```

*Técnico: el `pendingCount: 0` de la respuesta aquí NO significa "sin pendientes"; cuando el destino no es DONE, el servidor no las cuenta (contrato §4.4). R1 sigue con 2 pendientes, visible al recargar el árbol.*

---

### Caso F — 401 · Petición sin token

**Objetivo:** sin sesión, el servidor rechaza y la interfaz lo informa.

**Paso 1 — preparar.** En `src/.env`, deja `VITE_DEV_AUTH_TOKEN=` (vacío). Recrea el web:
```
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d
```
Recarga el navegador con Ctrl+Shift+R.

**Paso 2 — observar.**
- **Interfaz (esperado):** **"Tu sesión no está activa. Inicia sesión de nuevo para continuar."** (el árbol no carga).
- **Red (esperado):** la petición a `.../cards`: en Request Headers **NO** aparece `Authorization`; **Status: 401**; respuesta `{"code":"UNAUTHENTICATED","error":"..."}`.
- **Servidor:** el `DevAuthGuard` rechaza **antes** de entrar al controlador.
- **Base de datos:** sin cambios.
- **Contraste:**
  ```
  curl.exe -s -i http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards
  # Esperado: HTTP/1.1 401 ; {"code":"UNAUTHENTICATED",...}
  ```

**Paso 3 — restaurar.** `VITE_DEV_AUTH_TOKEN=tok-ana-xxxx` y recrea el web.

---

### Caso G — 403 · Usuario que no es miembro (token de luis)

**Objetivo:** un usuario identificado pero sin membresía recibe acceso denegado.

**Paso 1 — preparar.** En `src/.env`, `VITE_DEV_AUTH_TOKEN=tok-luis-xxxx`. Recrea el web y recarga (Ctrl+Shift+R).

**Paso 2 — observar.**
- **Interfaz (esperado):** **"No tienes acceso a este equipo."** (el árbol no carga).
- **Red (esperado):** la petición a `.../cards`: en Request Headers **SÍ** aparece `Authorization: Bearer tok-luis-xxxx` (a diferencia del 401); **Status: 403**; respuesta `{"code":"ACCESS_DENIED","error":"..."}`.
- **Servidor:** el guard identifica a luis (pasa el 401) → el controlador valida → `findMembership(luis, equipoA)` = `null` → 403. *El orden importa (ADR 0007): el 403 va después del 400.*
- **Base de datos:** sin cambios.
- **Contraste:**
  ```
  curl.exe -s -i http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards -H "Authorization: Bearer tok-luis-xxxx"
  # Esperado: HTTP/1.1 403 ; {"code":"ACCESS_DENIED",...}
  ```

**Paso 3 — restaurar.** `VITE_DEV_AUTH_TOKEN=tok-ana-xxxx` y recrea el web.

---

### Caso H — 404 · Tarjeta inexistente

**Objetivo:** mover una tarjeta que no existe en el equipo devuelve 404.

**Paso 1 — acción (contraste directo).** Con el token de ana, un id inexistente (`…999`):
```
curl.exe -s -i -X PATCH http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000999/move -H "Authorization: Bearer tok-ana-xxxx" -H "Content-Type: application/json" -d '{\"targetColumn\":\"DONE\",\"position\":4}'
```
- **Esperado:** **Status 404**, respuesta `{"code":"CARD_NOT_FOUND","error":"..."}`.
- **Servidor:** guard (ok) → validación (ok) → membresía (ok) → `CardMoveService` no encuentra la tarjeta → `NotFoundError` → el filtro lo traduce a 404 con `code`.
- **Interfaz:** si se provoca desde la app (al cerrar una tarjeta ya borrada por otra vía), aparece **"Esta tarjeta ya no existe. Actualiza el tablero para ver los cambios."**
- **Base de datos:** sin cambios.

---

### Caso I — Servidor caído

**Objetivo:** si el backend no responde, la interfaz avisa y la tarjeta vuelve.

**Paso 1 — preparar.** Con la app abierta y el token de ana restaurado, detén el backend:
```
docker compose stop api
```

**Paso 2 — acción.** En la app, selecciona una tarjeta y pulsa "Cerrar (a Hecho)".
- **Interfaz (esperado):** tras unos segundos, **"No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo."**; la tarjeta vuelve a su columna. *El cliente aborta a los 10 s (`AbortController`) y lo trata como fallo de red.*
- **Red (esperado):** la petición `move` aparece fallida (en rojo / "(failed)"), sin código 2xx/4xx.
- **Base de datos:** sin cambios.

**Paso 3 — reactivar:**
```
docker compose start api
docker compose ps   # espera a api (healthy)
```
Recarga con Ctrl+Shift+R: el árbol vuelve.

---

## 7. Verificación rápida de la barra de acciones (T5.2)

| # | Comprobación | Esperado |
|---|---|---|
| 1 | Sin seleccionar tarjeta | La barra dice "Selecciona una tarjeta…"; botones deshabilitados |
| 2 | Seleccionar una tarjeta en el tablero | La barra muestra su título y columna; habilita los botones |
| 3 | Botón de la columna actual | Deshabilitado (no se mueve a donde ya está) |
| 4 | Tarjeta en Hecho | "Cerrar (a Hecho)" deshabilitado; solo mover a Por hacer/En progreso |
| 5 | Botón "Cerrar" dentro de la tarjeta (maqueta) | Equivale a "Cerrar (a Hecho)" de la barra |
| 6 | Tras cualquier acción | El árbol se recarga (nuevo GET en Red); contadores al día |
| 7 | Durante la petición | Botones deshabilitados (estado de carga) |

**Resumen de la trazabilidad (lo más importante para la defensa):** cada operación se puede seguir por las cinco capas — interfaz → `api.ts` (`fetchTree`/`moveCard`) → controlador (`CardTreeController`/`BoardController`) → servicio (`CardTreeService`/`CardMoveService` + `CompletionRule`) → repositorio (`PgCardRepository`) → tabla `tarjetas`. El diagrama por capas y la matriz de trazabilidad están en `05_integracion_ui_rf_arb_07.md` §5 y §5.3.

---

## 8. Resolución de problemas frecuentes

| Síntoma | Causa | Qué hacer |
|---|---|---|
| `failed to connect to the docker API ... dockerDesktopLinuxEngine` | Docker Desktop no está arrancado | Ábrelo, espera "Engine running", comprueba con `docker info` |
| `El operador '<' está reservado para uso futuro` | Usaste la redirección `<` de Linux en PowerShell | Usa `Get-Content archivo.sql -Raw | docker compose exec -T db psql ...` |
| `curl` da error con `-s`, `-i`, `-X`, `-d` ("no se encuentra el parámetro…") | En Windows PowerShell `curl` es alias de `Invoke-WebRequest` y no acepta flags de curl | Usa **`curl.exe`** (curl real de Windows), o la alternativa nativa `Invoke-RestMethod` de abajo |

### Alternativa nativa de PowerShell (sin curl)

Si prefieres no usar `curl.exe`, estos equivalentes son 100% PowerShell y no necesitan escapar comillas en el JSON:

```powershell
# GET del árbol (como ana) — muestra el cuerpo ya parseado
Invoke-RestMethod -Uri "http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards" -Headers @{ Authorization = "Bearer tok-ana-xxxx" }

# PATCH mover (el body va en una variable, sin escapar comillas)
$body = '{"targetColumn":"DONE","position":4}'
Invoke-RestMethod -Method Patch -Uri "http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards/0d000000-0000-4000-8000-000000000111/move" -Headers @{ Authorization = "Bearer tok-ana-xxxx" } -ContentType "application/json" -Body $body
```

Para ver el **código de estado** de un 401/403/404 (en Windows PowerShell 5.1, estos lanzan excepción), envuélvelo en try/catch:

```powershell
try {
  Invoke-RestMethod -Uri "http://localhost:3000/api/teams/e0000000-0000-4000-8000-00000000000a/cards" -Headers @{ Authorization = "Bearer tok-luis-xxxx" }
} catch {
  "Status: $($_.Exception.Response.StatusCode.value__)"   # Esperado: 403
}
```
| `cp : no se reconoce...` | `cp` es de Linux/Mac | Usa `Copy-Item .env.local.example .env` |
| Árbol **en blanco** | El `web` arrancó **sin** las variables `VITE_` | Recrea los contenedores (Paso 2-3); confirma con `docker compose exec -T web sh -c 'echo $VITE_DEV_TEAM_ID'`; abre con Ctrl+Shift+R |
| Aviso "Define VITE_DEV_TEAM_ID…" en vez del árbol | Falta `VITE_DEV_TEAM_ID` en el `.env` | Añádela y recrea los contenedores |
| Todo responde **401** | Falta `DEV_AUTH_TOKENS` en el `api`, o el token del navegador no está en esa lista | Revisa que `VITE_DEV_AUTH_TOKEN` sea uno de los de `DEV_AUTH_TOKENS`; recrea |
| Tablero **vacío** (sin tarjetas) | No se cargó el seed `003` | Ejecuta la sección 4; confirma `count=9` |
| No aparece la petición en Red | Filtro activo o Red se abrió tarde | Borra el filtro; abre Red antes de pulsar |
| `api (unhealthy)` al arrancar | El api arrancó antes que la base | `docker compose restart api`, espera ~20 s; o repite el Paso 2 (db primero) |
| 500 al mover | Falta el esquema `001` o un id no es UUID | Carga `001`; usa ids UUID válidos |
| El frontend no refleja cambios de código | Hot-reload no detecta cambios (Docker en Windows/macOS) | `WATCH_POLLING=true` en el `.env` y recrea |

---

## 9. Para el README (pasos reproducibles resumidos)

> Texto propuesto para que el coordinador lo pegue en el README. No se edita el README directamente.

```markdown
### Probar RF-ARB-07 (árbol de proyecto) en local
1. Requisitos: Docker Desktop en ejecución y Node 22.
2. Desde `src/`: copia `.env.local.example` a `.env` y completa las variables de
   integración (`DEV_AUTH_TOKENS`, `VITE_DEV_AUTH_TOKEN`, `VITE_DEV_TEAM_ID`).
3. Levanta la base primero y luego api/web:
   docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d db   (espera healthy)
   docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d
4. Carga esquema y datos de prueba (con los contenedores arriba): backend/sql/001, 002 y 003
   (PowerShell: Get-Content archivo.sql -Raw | docker compose exec -T db psql -U g2_team_4_user -d g2-team-4-db).
5. Abre http://localhost:5173 → "Árbol de proyecto".
6. Prueba: cerrar "Maqueta del árbol" (bloqueo), cerrar "Estilos de estados" y luego
   "Maqueta del árbol" (éxito), cerrar "Entregar RF-ARB-07" (bloqueo de 2).
7. Documentación: docs/design/03 (contrato), 05 (integración), 06 (pruebas, esta guía).
8. Requerimiento: docs/requerimientos/RF-ARB-07.md.
```

---

## 10. Nota de estado

Los resultados son los **esperados** según el contrato §9. La ejecución real (navegador + base) la realiza la responsable, en vivo durante la defensa. Los componentes simulados o parciales (autenticación temporal por tokens del ADR 0007, aviso en tiempo real no implementado, atomicidad parcial de RN-12) están declarados en `05_integracion_ui_rf_arb_07.md` §8.
