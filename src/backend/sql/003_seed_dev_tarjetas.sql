-- =============================================================================
-- 003_seed_dev_tarjetas.sql
-- Datos de PRUEBA (desarrollo) para probar PATCH /api/teams/:teamId/cards/:cardId/move
-- de RF-ARB-07 con base real. SOLO desarrollo; NO ejecutar contra la base oficial.
--
-- Requiere: 001_rf_arb_07.sql (esquema) y 002_seed_dev_membresias.sql (equipo A + ana).
-- Equipo A (del seed 002): e0000000-0000-4000-8000-00000000000a
--
-- UUIDs fijos para usarlos en Postman. Idempotente (ON CONFLICT DO NOTHING).
--
-- Escenarios que habilita (token de ana = miembro del equipo A):
--   * MOVED   : mover PADRE-A a en_progreso (destino != hecho -> siempre se guarda).
--               o mover HOJA (sin subtareas) a hecho.
--   * BLOCKED : mover PADRE-A a hecho; tiene una subtarea en por_hacer (RN-12).
--   * 404     : usar un cardId con forma UUID pero inexistente (abajo se indica uno).
-- =============================================================================

-- PADRE-A: tarjeta padre con una subtarea pendiente -> cerrar da BLOCKED.
INSERT INTO tarjetas (id, equipo_id, padre_id, titulo, columna, posicion) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'e0000000-0000-4000-8000-00000000000a', NULL,
   'Padre con subtarea pendiente', 'en_progreso', 1)
ON CONFLICT (id) DO NOTHING;

-- Subtarea de PADRE-A, en por_hacer (NO hecha) -> hace que cerrar el padre se bloquee.
INSERT INTO tarjetas (id, equipo_id, padre_id, titulo, columna, posicion) VALUES
  ('a1000000-0000-4000-8000-000000000002', 'e0000000-0000-4000-8000-00000000000a',
   'a1000000-0000-4000-8000-000000000001',
   'Subtarea pendiente del padre', 'por_hacer', 1)
ON CONFLICT (id) DO NOTHING;

-- HOJA: tarjeta sin subtareas -> mover a hecho da MOVED (no hay pendientes que bloqueen).
INSERT INTO tarjetas (id, equipo_id, padre_id, titulo, columna, posicion) VALUES
  ('a1000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-00000000000a', NULL,
   'Tarjeta hoja sin subtareas', 'por_hacer', 2)
ON CONFLICT (id) DO NOTHING;

-- Nota para el 404: NO insertar esta; usarla como cardId inexistente en Postman:
--   a1000000-0000-4000-8000-0000000000ff
