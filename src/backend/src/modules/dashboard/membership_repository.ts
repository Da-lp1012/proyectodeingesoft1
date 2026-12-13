import { Inject, Injectable } from '@nestjs/common';
import { DbService } from '../../db/db_service';
import { Membership } from './membership_model';

// Contrato para consultar membresias (relacion usuario <-> equipo).
// Lo usa la verificacion de acceso de RF-ARB-07 (ADR 0007): el BoardController
// (T3.2, Fredy) llama findMembership y responde 403 ACCESS_DENIED si es null.
//
// Pertenece al futuro Modulo Users; vive en dashboard/ de forma temporal porque
// es lo unico de membresias que este sprint necesita. En los tests se puede
// implementar en memoria, igual que CardRepository.
export interface MembershipRepository {
  // Devuelve la membresia del usuario en el equipo, o null si no es miembro.
  // Se devuelve la membresia completa (no solo un boolean) para que quien la use
  // tenga disponible es_admin sin una segunda consulta.
  findMembership(userId: string, teamId: string): Promise<Membership | null>;
}

// Las interfaces no existen en runtime; Nest necesita este token para inyectarla.
export const membershipRepositoryToken = Symbol('MembershipRepository');

// Forma de la fila tal como sale de la base (snake_case).
interface MembershipRow {
  id: string;
  usuario_id: string;
  equipo_id: string;
  es_admin: boolean;
  unido_en: Date;
}

// Traduce snake_case -> camelCase; el resto del sistema nunca ve snake_case.
function toMembership(row: MembershipRow): Membership {
  return {
    id: row.id,
    userId: row.usuario_id,
    teamId: row.equipo_id,
    isAdmin: row.es_admin,
    joinedAt: row.unido_en.toISOString(),
  };
}

// Solo acceso a datos: SQL explicito y parametrizado ($1, $2...), sin reglas de
// negocio. La decision del 403 la toma el controlador, no este repositorio.
@Injectable()
export class PgMembershipRepository implements MembershipRepository {
  constructor(@Inject(DbService) private readonly db: DbService) {}

  async findMembership(userId: string, teamId: string): Promise<Membership | null> {
    const result = await this.db.query<MembershipRow>(
      `SELECT id, usuario_id, equipo_id, es_admin, unido_en
         FROM membresias
        WHERE usuario_id = $1 AND equipo_id = $2`,
      [userId, teamId],
    );
    return result.rows.length > 0 ? toMembership(result.rows[0]) : null;
  }
}
