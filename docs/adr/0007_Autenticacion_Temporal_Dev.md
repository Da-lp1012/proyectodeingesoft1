# ADR 0007: Autenticación temporal con tokens de desarrollo (primera entrega)

* **Estado:** Aceptado
* **Fecha:** 2026-12-09
* **Autores:** David Esteban Raigosa Socha  
&emsp; &emsp; &ensp; &nbsp; Deisy Viviana Lara Sisa  
&emsp; &emsp; &ensp; &nbsp; Hare Zeiyiukuin Atehortua Rincon  
&emsp; &emsp; &ensp; &nbsp; Fredy Humberto Garzon Salgado  
&emsp; &emsp; &ensp; &nbsp; Silvana Ramìrez Ardila

## Contexto

El requerimiento RF-ARB-07 y las reglas RN-01 y RNF-SEG-02 exigen que el servidor verifique, en cada operación sobre un recurso de equipo, que el usuario pertenece al equipo propietario. El diseño (Deliverable 2) ubica esa verificación en el `BoardController`, que pide la membresía al Módulo Users mediante `findMembership(userId, teamId)` y responde `ACCESS_DENIED` (HTTP 403) cuando el usuario no es miembro.

El problema para la primera entrega: el servidor no sabe quién hace la petición, porque **no existe login ni sesión** (OQ-1 del diseño). Las tablas de Silvana (`usuarios`, `equipos`, `membresias`) ya contienen los datos, pero falta identificar al solicitante. Sin esa identidad, el error 403 no se puede implementar ni probar, y el módulo de cuentas completo (`RF-CUE-*`) no entra en este sprint.

Se necesita una forma de identificar al solicitante que permita probar los escenarios de autorización (401, 403, 200) en la primera entrega, sin construir el módulo de usuarios completo.

## Decisión

Para la primera entrega se adopta una **identificación temporal mediante tokens de desarrollo**, verificada por un *guard* de NestJS. No es autenticación real: es un mecanismo de desarrollo que ocupa el lugar del futuro login y usa la misma cabecera `Authorization`, de modo que al implementar el login real solo se reemplace el guard.

**Funcionamiento:**

1. En el archivo `.env` del servidor (no versionado) se mapea cada token a un usuario de prueba:
   `DEV_AUTH_TOKENS=tok-ana-xxxx:<uuid de ana>,tok-luis-xxxx:<uuid de luis>`
2. El cliente (Postman) envía la cabecera `Authorization: Bearer tok-ana-xxxx`.
3. Un *guard* de NestJS valida el token:
   * sin token o token inválido → **401 `UNAUTHENTICATED`**
   * token válido → deja el `userId` del usuario correspondiente en la petición
4. El controlador, ya con el `userId`, aplica el orden del contrato:
   1. valida la entrada → **400 `INVALID_INPUT`**
   2. verifica la membresía con `findMembership(userId, teamId)` → **403 `ACCESS_DENIED`** si no es miembro
   3. llama al servicio → **404 `CARD_NOT_FOUND`** o **200** (`MOVED` / `BLOCKED`)

**Códigos HTTP (resuelve la propuesta P13 del contrato):**

| Código | HTTP | Cuándo |
|---|---|---|
| `INVALID_INPUT` | 400 | Entrada inválida (columna inexistente, posición fuera de rango, identificador que no es UUID). Un solo código para toda entrada inválida; no se usa 422. |
| `UNAUTHENTICATED` | 401 | Falta el token o es inválido. |
| `ACCESS_DENIED` | 403 | El usuario está identificado pero no es miembro del equipo. Se responde 403 tanto si el equipo no existe como si el usuario no es miembro, para no revelar qué equipos existen; el 404 queda solo para `CARD_NOT_FOUND`. |
| `CARD_NOT_FOUND` | 404 | La tarjeta no existe en el equipo (o es de otro equipo). |

**Dos condiciones de la decisión:**

1. Los tokens de desarrollo **solo** operan en desarrollo: si `DEV_AUTH_TOKENS` no está definida, el guard no acepta ningún token. Los tokens nunca se escriben en el código ni se versionan.
2. La verificación de membresía se hace **en el controlador, no en el guard**. Los guards se ejecutan antes de la validación de entrada; si la membresía estuviera en el guard, el 403 saldría antes que el 400 y un `teamId` mal formado llegaría a PostgreSQL y produciría un 500. El guard solo identifica (401); el controlador valida (400) y luego verifica la membresía (403).

**Reparto de la implementación (primera entrega):**

| Pieza | Responsable |
|---|---|
| Guard temporal en `common/` y lectura de `DEV_AUTH_TOKENS` | David |
| `findMembership` sobre `membresias` y datos de prueba (ana miembro del equipo A, luis no) | Silvana (T1.2) |
| Uso de `findMembership` en el `BoardController`, respuesta 403 y pruebas 401/403/200 en Postman | Fredy (T3.2) |
| Cliente web que interpreta `UNAUTHENTICATED` y `ACCESS_DENIED` | Deisy (T5.1) |

El guard entrega el `userId` en la petición bajo un nombre acordado entre David y Fredy, de modo que el controlador pueda desarrollarse en paralelo.

## Alternativas consideradas

* **Que el cliente envíe el `userId` en la petición:** se descartó porque cualquiera podría hacerse pasar por otro usuario desde Postman. Lo prohíbe el supuesto A-2 de Deliverable 2 y rompe el escenario AC-ARB-07.4 (una petición sin permiso debe ser rechazada).
* **Fijar un único usuario en el `.env`:** se descartó porque obligaría a reiniciar el servidor para probar con otro usuario; con el mapa de tokens se prueban varios usuarios sin reiniciar.
* **Implementar el login real (módulo Users, `RF-CUE-*`):** se descartó para esta entrega porque es un módulo completo que no entra en el alcance del sprint; se difiere a OQ-1.
* **Usar 422 para la entrada inválida:** se descartó para no tener 400 y 422 en casos casi iguales, que complican al cliente.
* **Usar 404 cuando el usuario no es miembro:** se descartó por seguridad; responder 403 de forma uniforme evita que alguien deduzca qué equipos existen.

## Consecuencias

* **Positivas:**
  * El error 403 (y el 401) se pueden implementar y probar en la primera entrega sin esperar al módulo de usuarios.
  * El cliente no elige su identidad: presenta una credencial que solo el servidor valida, respetando RN-01 y RNF-SEG-02.
  * Usa la misma cabecera `Authorization` que tendrá el login real; migrar al login definitivo solo requiere reemplazar el guard, sin tocar controladores ni servicios.
  * `CardMoveService` (lógica de negocio, T2.1) no cambia: sigue asumiendo que la membresía ya fue verificada antes de llamarlo.

* **Negativas / Riesgos:**
  * No es autenticación real: no hay contraseñas, expiración ni protección criptográfica. Es exclusivamente para desarrollo y pruebas.
  * Si por error `DEV_AUTH_TOKENS` quedara definida en un entorno no-desarrollo, cualquiera con un token de prueba entraría. Mitigación: la variable no se versiona y solo se define en entornos de desarrollo.
  * Introduce una pieza compartida en `common/` (el guard) que debe tener un solo dueño para evitar conflictos de merge.
  * La decisión es temporal: debe retirarse o reemplazarse cuando se implemente el login real (OQ-1), registrándolo en un ADR posterior.

## Referencias

* ADR 0001: Elección de Stack tecnológico (`docs/adr/0001_Eleccion_Stack.md`) — guards de NestJS.
* ADR 0003: Validación de la regla de cierre en el servidor (`docs/adr/0003_Validacion_Cierre_En_Servidor.md`).
* Contrato de RF-ARB-07 (`docs/design/03_Contratos_JSON_RF-ARB-07.md`) — propuestas P13 (códigos 400/403), P5 (formato `{ code, error }`) y P8 (401).
* Deliverable 2 (`docs/design/02_Interaction_and_Data_Design.md`) — supuesto A-2 (la identidad sale de la sesión), OQ-1 (sesión pendiente).
