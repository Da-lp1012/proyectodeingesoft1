-- =============================================================================
-- 003_seed_dev_arbol_rf_arb_07.sql
-- Datos de PRUEBA del arbol de RF-ARB-07 para las evidencias E2E de T5.2.
--
-- Reproduce el arbol del contrato T3.1 (03_Contratos_JSON_RF-ARB-07.md, Seccion 9.1),
-- en el equipo A de prueba. Permite demostrar en el navegador y en PostgreSQL:
--   - CU-19 / RN-12: un padre no se cierra con subtareas directas pendientes.
--   - AC-ARB-07.1 (R2 con D1 en en_progreso), .2 (cerrar D1 y luego R2), .3 (R1).
--
-- IMPORTANTE:
--   * SOLO para entornos de DESARROLLO / base de PRUEBA. NO ejecutar contra la base
--     oficial del equipo.
--   * Requiere 001_rf_arb_07.sql (esquema) y 002_seed_dev_membresias.sql (ana, luis,
--     equipo A) ya aplicados.
--   * Idempotente: ON CONFLICT (id) DO NOTHING permite re-ejecutarlo sin duplicar.
--
-- TRADUCCION de columnas (contrato -> base), segun pg_card_repository.ts:
--   TO_DO -> 'por_hacer'   IN_PROGRESS -> 'en_progreso'   DONE -> 'hecho'
--
-- Autoria: lo escribio T5.2 (Deisy) como dato de prueba para las evidencias;
-- se adopta como seed versionado del proyecto (Repositorio + BD, Silvana).
-- Ver docs/design/07_defectos_y_parches_integracion_T5.2.md.
-- =============================================================================

-- Arbol del contrato Seccion 9.1 (equipo A = e0000000-0000-4000-8000-00000000000a).
--
--   R1 "Entregar RF-ARB-07"   raiz   en_progreso  pos 1
--     C1 "Tablas SQL"         hija   hecho        pos 1
--     C2 "Contratos JSON"     hija   hecho        pos 2
--     C3 "Revision de diseno" hija   hecho        pos 3
--     C4 "Controlador"        hija   por_hacer    pos 1
--       N1 "Pruebas en Postman" nieta por_hacer   pos 2
--     C5 "Cliente HTTP"       hija   en_progreso  pos 3
--   R2 "Maqueta del arbol"    raiz   en_progreso  pos 2
--     D1 "Estilos de estados" hija   en_progreso  pos 4
--
-- Pendientes directas (lo que ve RN-12 al cerrar):
--   R1 -> C4 (por_hacer) y C5 (en_progreso) => 2 pendientes  (AC-ARB-07.3 usa a R1)
--   R2 -> D1 (en_progreso)                  => 1 pendiente   (AC-ARB-07.1 usa a R2)
--   C4 -> N1 (por_hacer)                    => 1 pendiente

INSERT INTO tarjetas (id, equipo_id, padre_id, titulo, columna, posicion) VALUES
  -- Raiz R1 y sus hijas
  ('0d000000-0000-4000-8000-000000000101', 'e0000000-0000-4000-8000-00000000000a', NULL,
   'Entregar RF-ARB-07', 'en_progreso', 1),
  ('0d000000-0000-4000-8000-000000000102', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000101',
   'Tablas SQL', 'hecho', 1),
  ('0d000000-0000-4000-8000-000000000103', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000101',
   'Contratos JSON', 'hecho', 2),
  ('0d000000-0000-4000-8000-000000000104', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000101',
   'Revision de diseno', 'hecho', 3),
  ('0d000000-0000-4000-8000-000000000105', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000101',
   'Controlador', 'por_hacer', 1),
  ('0d000000-0000-4000-8000-000000000106', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000101',
   'Cliente HTTP', 'en_progreso', 3),
  -- Nieta N1 (hija de C4)
  ('0d000000-0000-4000-8000-000000000107', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000105',
   'Pruebas en Postman', 'por_hacer', 2),
  -- Raiz R2 y su hija D1
  ('0d000000-0000-4000-8000-000000000111', 'e0000000-0000-4000-8000-00000000000a', NULL,
   'Maqueta del arbol', 'en_progreso', 2),
  ('0d000000-0000-4000-8000-000000000112', 'e0000000-0000-4000-8000-00000000000a', '0d000000-0000-4000-8000-000000000111',
   'Estilos de estados', 'en_progreso', 4)
ON CONFLICT (id) DO NOTHING;

-- Para repetir una prueba desde cero (devolver el arbol a su estado de partida),
-- borra las tarjetas del equipo A y vuelve a ejecutar este script.
-- OJO: este DELETE borra TODAS las tarjetas del equipo A de la base de prueba,
-- no solo las de este seed. Usarlo solo en la base de prueba/desechable.
--   DELETE FROM tarjetas WHERE equipo_id = 'e0000000-0000-4000-8000-00000000000a';
