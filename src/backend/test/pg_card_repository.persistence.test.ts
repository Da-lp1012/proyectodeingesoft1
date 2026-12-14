import 'reflect-metadata';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { DbService } from '../src/db/db_service';
import { Column } from '../src/modules/dashboard/card_model';
import { PgCardRepository } from '../src/modules/dashboard/pg_card_repository';

// =============================================================================
// Pruebas de PERSISTENCIA contra una base de PostgreSQL de PRUEBA (no la oficial).
// A diferencia de los tests unitarios (que usan un repositorio en memoria), estos
// ejecutan SQL real contra la base, y verifican las dos cosas que pide la entrega:
//   1) ESTADO GUARDADO: que updateColumn persiste de verdad (se relee de la base).
//   2) RESTRICCION: que la base rechaza un dato invalido (CHECK de `columna`).
//
// Requiere el esquema de 001_rf_arb_07.sql aplicado y las variables DB_* del .env
// apuntando a una base de PRUEBA/desechable. Cada test limpia las tablas antes de
// correr, por eso NO debe apuntarse a la base oficial del equipo.
//
// Correr:  cd src/backend && npx vitest run test/pg_card_repository.persistence.test.ts
// =============================================================================

let db: DbService;
let repo: PgCardRepository;
let teamId: string;

beforeAll(() => {
  db = new DbService();
  repo = new PgCardRepository(db);
});

afterAll(async () => {
  await db.onModuleDestroy(); // cierra el pool de conexiones
});

beforeEach(async () => {
  // Deja las tablas limpias. El ON DELETE de las FK se encarga del resto.
  await db.query('DELETE FROM tarjetas');
  await db.query('DELETE FROM membresias');
  await db.query('DELETE FROM equipos');

  const equipo = await db.query<{ id: string }>(
    `INSERT INTO equipos (nombre) VALUES ('Equipo persistencia') RETURNING id`,
  );
  teamId = equipo.rows[0].id;
});

describe('PgCardRepository — persistencia contra PostgreSQL', () => {
  // --- Prueba 1: ESTADO GUARDADO ---
  it('updateColumn persiste columna y posicion en la base (se releen de Postgres)', async () => {
    // Inserta una tarjeta en 'por_hacer', posicion 1.
    const insert = await db.query<{ id: string }>(
      `INSERT INTO tarjetas (equipo_id, titulo, columna, posicion)
       VALUES ($1, 'Tarea', 'por_hacer', 1) RETURNING id`,
      [teamId],
    );
    const cardId = insert.rows[0].id;

    // Accion: mover a DONE, posicion 2, a traves del repositorio real.
    await repo.updateColumn(cardId, Column.DONE, 2);

    // Verificacion: releer DIRECTO de la base (no del valor en memoria) confirma
    // que el cambio quedo guardado y traducido a los valores de la tabla.
    const row = await db.query<{ columna: string; posicion: number }>(
      'SELECT columna, posicion FROM tarjetas WHERE id = $1',
      [cardId],
    );
    expect(row.rows[0].columna).toBe('hecho'); // DONE -> 'hecho' en la base
    expect(row.rows[0].posicion).toBe(2);

    // Y a traves del repositorio, la tarjeta se lee traducida de vuelta a Column.
    const card = await repo.findById(teamId, cardId);
    expect(card?.column).toBe(Column.DONE);
    expect(card?.position).toBe(2);
  });

  // --- Prueba 2: RESTRICCION ---
  it('la base rechaza una columna invalida por el CHECK de `columna`', async () => {
    // 'cerrado' no es un estado valido: la tabla solo permite
    // por_hacer / en_progreso / hecho (CHECK de 001_rf_arb_07.sql).
    // Se espera que el INSERT falle, es decir, que la restriccion proteja los datos.
    await expect(
      db.query(
        `INSERT INTO tarjetas (equipo_id, titulo, columna, posicion)
         VALUES ($1, 'Invalida', 'cerrado', 1)`,
        [teamId],
      ),
    ).rejects.toThrow();

    // Y confirma que, tras el rechazo, no quedo ninguna fila guardada.
    const count = await db.query<{ total: number }>(
      `SELECT count(*)::int AS total FROM tarjetas WHERE equipo_id = $1`,
      [teamId],
    );
    expect(count.rows[0].total).toBe(0);
  });
});
