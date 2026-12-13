// Modelo de dominio de una membresia (relacion usuario <-> equipo).
// Pertenece conceptualmente al Modulo Users (RF-CUE-*), que aun no existe.
// Mientras tanto vive en dashboard/ porque RF-ARB-07 lo necesita para la
// verificacion de acceso (ADR 0007: findMembership -> 403 ACCESS_DENIED).
// Cuando se implemente el Modulo Users, este modelo y su repositorio se mueven alli.
//
// Lo que ve el resto del sistema: camelCase. El repositorio traduce desde la
// forma snake_case de la tabla `membresias` (001_rf_arb_07.sql).
export interface Membership {
  id: string; // uuid
  userId: string; // uuid del usuario
  teamId: string; // uuid del equipo
  isAdmin: boolean; // es_admin en la base
  joinedAt: string; // unido_en, fecha ISO
}
