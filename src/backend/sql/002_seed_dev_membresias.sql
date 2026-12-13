-- =============================================================================
-- 002_seed_dev_membresias.sql
-- Datos de PRUEBA para desarrollo (ADR 0007: autenticacion temporal con tokens).
-- Crean el escenario minimo para probar la verificacion de acceso de RF-ARB-07:
--   - ana  -> SI es miembro del equipo A  -> findMembership devuelve su membresia
--   - luis -> NO es miembro del equipo A  -> findMembership devuelve null (-> 403)
--
-- SOLO para entornos de desarrollo. NO ejecutar contra la base oficial del equipo.
-- Los uuid son fijos para que coincidan con los del .env (DEV_AUTH_TOKENS):
--   DEV_AUTH_TOKENS=tok-ana-xxxx:<uuid de ana>,tok-luis-xxxx:<uuid de luis>
--
-- Idempotente: ON CONFLICT DO NOTHING permite re-ejecutarlo sin duplicar.
-- Requiere el esquema de 001_rf_arb_07.sql ya aplicado.
-- =============================================================================

-- Usuarios de prueba (uuid fijos; usar estos mismos en DEV_AUTH_TOKENS).
INSERT INTO usuarios (id, correo, nombre, contrasena_hash) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'ana@dev.local',  'Ana (dev)',  'dev-no-login'),
  ('b0000000-0000-4000-8000-00000000000b', 'luis@dev.local', 'Luis (dev)', 'dev-no-login')
ON CONFLICT (id) DO NOTHING;

-- Equipo A de prueba (uuid fijo).
INSERT INTO equipos (id, nombre) VALUES
  ('e0000000-0000-4000-8000-00000000000a', 'Equipo A (dev)')
ON CONFLICT (id) DO NOTHING;

-- Membresia: SOLO Ana pertenece al equipo A. Luis queda fuera a proposito,
-- para poder probar el escenario 403 (usuario identificado pero no miembro).
INSERT INTO membresias (usuario_id, equipo_id, es_admin) VALUES
  ('a0000000-0000-4000-8000-00000000000a', 'e0000000-0000-4000-8000-00000000000a', true)
ON CONFLICT (usuario_id, equipo_id) DO NOTHING;
