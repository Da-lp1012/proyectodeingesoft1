# Slackless — Entrega 2

Slackless es una herramienta académica de colaboración para equipos, desarrollada para Ingeniería de Software I (2026-II, Universidad Nacional de Colombia, Sede Bogotá).

La Entrega 2 integra el requisito **RF-ARB-07 — Árbol del proyecto**: consulta las tarjetas del equipo y permite moverlas entre columnas. El cierre de una tarjeta padre aplica **RN-12** en el servidor. La interfaz comunica el resultado y vuelve a consultar el árbol para mostrar el estado actualizado.

## Tecnologías

- Frontend: React 19, Vite 7 y TypeScript.
- Backend: NestJS 11, Node.js 22 y TypeScript.
- Datos: PostgreSQL 16 mediante `pg`, SQL parametrizado y patrón Repository; no se usa ORM.
- Pruebas del backend: Vitest y Supertest.
- Entorno local: Docker Compose v2.

## Requisitos

- Docker Desktop en ejecución con Docker Compose v2.
- Node.js 22 y npm para ejecutar comprobaciones fuera de Docker.
- Windows PowerShell 5.1 para los comandos de esta guía.

Los comandos de Docker se ejecutan desde `src/`. Los comandos de npm se ejecutan en `src/backend/` o `src/frontend/`.

## Estructura del repositorio

```text
.
├── README.md
├── README_LICENSE.md
├── docs/
│   ├── adr/                 # Decisiones de arquitectura
│   ├── design/              # Diseño, contrato, cliente HTTP e integración
│   ├── diagramas/
│   ├── postman/             # Colecciones de RF-ARB-07
│   └── requerimientos/      # SRS, casos de uso y reglas
└── src/
    ├── docker-compose.yml            # API y web; DB se configura por entorno
    ├── docker-compose.local-db.yml  # añade PostgreSQL local de prueba
    ├── .env.example                 # plantilla para la DB del equipo
    ├── .env.local.example          # plantilla para la DB local desechable
    ├── backend/
    │   ├── sql/                    # esquema y seeds de desarrollo
    │   ├── src/modules/dashboard/  # controladores, servicios y repositorios
    │   └── test/                   # pruebas de backend
    └── frontend/
        └── src/
            ├── api.ts
            ├── app.tsx
            ├── card_tree/           # presentación del árbol
            └── card_tree_integration/ # integración UI/API de T5.2
```

## Arquitectura de RF-ARB-07

El navegador usa `CardTreeBoard` y `useCardTree` para integrar el cliente HTTP (`fetchTree`, `moveCard`) con `CardTreeView`. Las solicitudes usan rutas relativas `/api`; el servidor de desarrollo Vite las reenvía al servicio `api` de Compose. El backend separa la entrada HTTP (`CardTreeController`/`BoardController`), las reglas (`CardTreeService`, `CardMoveService`, `CompletionRule`) y la persistencia (`PgCardRepository`).

La respuesta del árbol es una lista plana. `parentId` expresa la jerarquía; `pendingChildrenCount` lo calcula el servicio para cada nodo contando solo las subtareas directas fuera de `DONE`.

## Configuración y ejecución local

### 1. Crear el entorno local

La configuración local de abajo usa exclusivamente el servicio PostgreSQL añadido por `docker-compose.local-db.yml`. No copies `.env.example` para esta demostración: esa plantilla está destinada a una base externa configurada por el equipo.

Desde PowerShell:

```powershell
Set-Location .\src

if (Test-Path .env) {
  throw 'Ya existe src/.env. Revísalo; no lo sobrescribas si puede apuntar a una base compartida.'
}
Copy-Item .env.local.example .env

if ($env:DB_HOST -and $env:DB_HOST -ne 'db') {
  throw 'DB_HOST del entorno de PowerShell no es db. Detente y revisa la configuración antes de levantar servicios.'
}
```

`.env.local.example` configura `DB_HOST=db`, `DB_PORT=5432` y credenciales de ejemplo locales, además de los puertos y variables de desarrollo. Compose puede dar prioridad a variables ya definidas en la sesión de PowerShell; por eso el bloque se detiene si `DB_HOST` apunta a otro host.

### 2. Levantar PostgreSQL, API y frontend

Usa **ambos** archivos Compose en todos los comandos que necesiten los servicios locales:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d db
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.local-db.yml ps
```

Espera a que `db` y `api` estén saludables. Antes de cargar cualquier SQL, comprueba el host configurado dentro de la API:

```powershell
$dbHost = docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T api printenv DB_HOST
if ($dbHost.Trim() -ne 'db') {
  throw "DB_HOST efectivo es '$dbHost', no db. No ejecutes SQL ni seeds."
}
```

Si el resultado no es `db`, detente. La API podría estar apuntando a una base externa.

Abre `http://localhost:5173`. Si `VITE_DEV_TEAM_ID` está definido, la aplicación monta el árbol integrado; si no, muestra un aviso de configuración. La API directa queda disponible en `http://localhost:3000`; los puertos se pueden cambiar con `API_PORT` y `WEB_PORT`.

### 3. Crear el esquema y cargar los datos de demostración

Hazlo solo después de confirmar que el `DB_HOST` efectivo es `db`. Desde `src/`, en PowerShell, aplica los scripts en este orden:

```powershell
Get-Content .\backend\sql\001_rf_arb_07.sql -Raw | docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db
Get-Content .\backend\sql\002_seed_dev_membresias.sql -Raw | docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db
Get-Content .\backend\sql\003_seed_dev_arbol_rf_arb_07.sql -Raw | docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db
```

`001` crea el esquema de RF-ARB-07; la API crea por separado la tabla `items` al arrancar. `002` prepara usuarios, equipo y membresías de desarrollo. `003_seed_dev_arbol_rf_arb_07.sql` crea las nueve tarjetas de la demostración del árbol. Los seeds usan `ON CONFLICT DO NOTHING`, así que repetirlos no restaura cambios ya hechos a las tarjetas.

Para esta demostración **no cargues también** `003_seed_dev_tarjetas.sql`: es otro conjunto de datos de desarrollo y combinado con el seed del árbol cambia el conjunto esperado.

Comprueba el número de tarjetas del equipo de demostración:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db -t -c "SELECT count(*) FROM tarjetas WHERE equipo_id='e0000000-0000-4000-8000-00000000000a';"
```

Se esperan nueve. No ejecutes estos comandos con `.env.example`, con `DB_HOST` remoto ni sobre una base compartida.

### 4. Reiniciar la demostración

Las acciones de la demo modifican las tarjetas. Para restaurar solo el equipo de prueba, vuelve a comprobar el `DB_HOST` efectivo con el bloque de la sección 2 y luego ejecuta, desde `src/`:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db -c "DELETE FROM tarjetas WHERE equipo_id='e0000000-0000-4000-8000-00000000000a';"
Get-Content .\backend\sql\003_seed_dev_arbol_rf_arb_07.sql -Raw | docker compose -f docker-compose.yml -f docker-compose.local-db.yml exec -T db psql -U g2_team_4_user -d g2-team-4-db
```

Ese `DELETE` borra las tarjetas del equipo de demostración en la DB local; no lo ejecutes contra una base compartida. Para detener el entorno y conservar sus datos:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml down
```

`down` conserva el volumen local. `down -v` borra ese volumen y todos sus datos; no es necesario para reiniciar la demostración.

## Variables de entorno

Compose lee `src/.env` para interpolar estas variables:

| Variable | Uso |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexión de la API a PostgreSQL. En la demo local, `DB_HOST=db`. |
| `API_PORT`, `WEB_PORT` | Puertos publicados para la API y el frontend. |
| `WATCH_POLLING` | Activa el polling de archivos si Docker Desktop no detecta cambios. |
| `DEV_AUTH_TOKENS` | Mapa de tokens de desarrollo a UUID de usuario que valida el backend. |
| `VITE_DEV_AUTH_TOKEN` | Token de prueba que el frontend envía como Bearer. |
| `VITE_DEV_TEAM_ID` | Equipo cuyo árbol se muestra en la aplicación. |

Compose entrega `VITE_DEV_AUTH_TOKEN` y `VITE_DEV_TEAM_ID` al proceso del servidor Vite mediante `environment`; en esta configuración de desarrollo no son `build args`. Vite las lee al iniciar el servidor. Si cambias `.env`, recrea `web` para que reciba los valores nuevos:

```powershell
docker compose -f docker-compose.yml -f docker-compose.local-db.yml up -d --force-recreate web
```

Las variables con prefijo `VITE_` se exponen al JavaScript del navegador. Usa únicamente valores de desarrollo; no pongas secretos reales en ellas. No subas el archivo `.env`.

## Autenticación de desarrollo

La integración usa el mecanismo temporal del ADR 0007, no un inicio de sesión real. `DEV_AUTH_TOKENS` relaciona tokens con usuarios; el cliente envía `Authorization: Bearer <token>`. En los datos de ejemplo, `tok-ana-xxxx` representa a una persona miembro del equipo de prueba y `tok-luis-xxxx` a una persona sin esa membresía. Son valores ficticios de desarrollo.

Sin un token reconocido, el backend responde `401 UNAUTHENTICATED`; un usuario autenticado que no pertenece al equipo recibe `403 ACCESS_DENIED`. El token `VITE_DEV_AUTH_TOKEN` es visible para el navegador y no sirve como credencial de producción.

## Endpoints de RF-ARB-07

Las rutas usan el proxy de Vite al ejecutarse desde el navegador. Se puede consultar directamente la API en `http://localhost:3000` (o el `API_PORT` configurado).

| Método y ruta | Resultado |
|---|---|
| `GET /api/teams/{teamId}/cards` | `200` con una lista de nodos `CardNode`; errores de validación, autenticación o membresía usan el formato `{ "code": "...", "error": "..." }`. |
| `PATCH /api/teams/{teamId}/cards/{cardId}/move` | Recibe `{ "targetColumn": "DONE", "position": 4 }`. Devuelve `200` tanto para `MOVED` como para `BLOCKED`. |
| `GET /api/health` | Estado de la API. |
| `GET /health/db` | Estado y datos de conexión de la base para desarrollo. |

Un nodo `CardNode` contiene `id`, `parentId`, `title`, `column`, `position` y `pendingChildrenCount`. Las columnas son `TO_DO`, `IN_PROGRESS` y `DONE`. La lista del árbol es plana y el orden es determinista: columna, posición e identificador.

Ejemplo del resultado de movimiento:

```json
{ "outcome": "MOVED", "pendingCount": 0 }
```

```json
{ "outcome": "BLOCKED", "pendingCount": 2 }
```

`BLOCKED` es una respuesta normal `HTTP 200`, no un error HTTP. `pendingCount` pertenece a la respuesta de movimiento; `pendingChildrenCount` del árbol lo calcula el servidor al consultar las subtareas directas. Los errores HTTP usan `{ "code": "...", "error": "..." }`; la interfaz muestra mensajes de usuario y no el texto técnico del backend.

## RN-12 y comportamiento visual

RN-12 bloquea mover una tarjeta a `DONE` cuando tiene una o más subtareas **directas** fuera de `DONE`. El servidor devuelve `BLOCKED` con el número de subtareas pendientes y no guarda el movimiento. La interfaz muestra el mensaje y vuelve a consultar el árbol. La regla no bloquea mover a `TO_DO` o `IN_PROGRESS`. El padre no se mueve automáticamente cuando cambia una hija (RN-13).

No hay actualizaciones en tiempo real para otros miembros en esta entrega. La comprobación RN-12 y el guardado tampoco están garantizados como una operación atómica frente a movimientos simultáneos; esa limitación de concurrencia está documentada como OQ-4.

## Comprobaciones y pruebas

Los lockfiles existen en `src/backend/` y `src/frontend/`; usa `npm ci` para instalar versiones reproducibles. Desde `src/`:

```powershell
Set-Location .\backend
npm ci
npm run typecheck
npm test -- test/app_module.test.ts test/board_controller.test.ts test/card_move_service.test.ts test/card_tree_service.test.ts test/completion_rule.test.ts test/dashboard_module.test.ts test/dev_auth_guard.test.ts test/exception_filter.test.ts test/items.test.ts

Set-Location ..\frontend
npm ci
npm run typecheck
npm run build
```

La selección explícita de pruebas del backend omite `test/pg_card_repository.persistence.test.ts`. Esa prueba instancia PostgreSQL y antes de cada caso borra **todas** las filas de `tarjetas`, `membresias` y `equipos`. No ejecutes `npm test` sin filtrar ni la prueba de persistencia contra la base compartida. La prueba de persistencia requiere una base PostgreSQL desechable, el esquema aplicado y variables `DB_*` que apunten a esa base.

El repositorio no tiene una suite automatizada de frontend para T5.2. La guía E2E describe comprobaciones manuales y sus resultados esperados; requiere levantar el entorno local indicado arriba. No se afirma aquí que esas pruebas se hayan ejecutado.

## Colecciones Postman

Estas colecciones están versionadas en `docs/postman/` y deben usarse contra un backend configurado con datos de prueba:

- [RF-ARB-07 T3.2 — mover/cerrar tarjeta](docs/postman/RF-ARB-07_T3.2.postman_collection.json)
- [RF-ARB-07 P4 — consultar el árbol](docs/postman/RF-ARB-07_P4_GET_arbol.postman_collection.json)

Ambas usan autenticación temporal de desarrollo; no apuntes las solicitudes ni sus datos de prueba a la base compartida.

## Documentación técnica

- [Requisito RF-ARB-07](docs/requerimientos/RF-ARB-07.md)
- [Casos de uso](docs/requerimientos/casos-de-uso.md)
- [Diseño arquitectónico](docs/design/01_Architectural_and_Detailed_Design.md)
- [Diseño de interacción y datos](docs/design/02_Interaction_and_Data_Design.md)
- [Contrato JSON T3.1 v0.6](docs/design/03_Contratos_JSON_RF-ARB-07.md)
- [Cliente HTTP y mensajes T5.1](docs/design/04_Cliente_HTTP_y_Mensajes_RF-ARB-07.md)
- [Integración UI/API T5.2](docs/design/05_integracion_ui_rf_arb_07.md)
- [Guía de pruebas E2E de RF-ARB-07](docs/design/06_pruebas_e2e_rf_arb_07.md)
- [Decisiones de arquitectura (ADR)](docs/adr/)
- [Diagramas](docs/diagramas/)

## Declaración de uso de IA

El equipo usó asistentes de IA como apoyo durante el desarrollo de la Entrega 2. Se declara aquí según la política del curso (Delivery 2, Sección 3).

**Herramientas usadas:**  Kiro (Claude), ChatGPT, GitHub Copilot, Claude, Gemini.

**Dónde y para qué se usó:**

- **Generación y revisión de código:** apoyo para redactar y revisar controladores, servicios y pruebas del flujo RF-ARB-07 (por ejemplo `BoardController`, `CardTreeController`, el registro del módulo y los tests de controlador).
- **Documentación:** apoyo para redactar este README, los documentos de diseño e integración y los comentarios del código.
- **Pruebas:** apoyo para diseñar los casos de prueba (unitarios, de persistencia y la verificación manual con Postman) y para preparar los datos de prueba (seeds del árbol).
- **Coordinación de integración:** apoyo para resolver conflictos de merge y revisar pull requests.

**Verificación y responsabilidad:** todo el código fue verificado por el equipo (typecheck en verde y pruebas pasando) antes de integrarlo a `main`. "La IA se usó como herramienta de apoyo y no para reemplazar el criterio del equipo: cada integrante comprende el diseño, la lógica y el funcionamiento de los componentes en los que participó, conforme a los lineamientos del curso."

## Equipo y licencia

- David Esteban Raigosa Socha
- Deisy Viviana Lara Sisa
- Hare Zeiyiukuin Atehortua Rincon
- Fredy Humberto Garzon Salgado
- Silvana Ramirez Ardila

El proyecto se distribuye bajo la [licencia MIT](docs/LICENSE).
