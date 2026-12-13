import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app_module';
import { DbService } from '../src/db/db_service';
import { DevAuthGuard } from '../src/common/dev_auth_guard';
import { Card, Column } from '../src/modules/dashboard/card_model';
import { CardRepository, cardRepositoryToken } from '../src/modules/dashboard/card_repository';
import { Membership } from '../src/modules/dashboard/membership_model';
import {
  MembershipRepository,
  membershipRepositoryToken,
} from '../src/modules/dashboard/membership_repository';

// Pruebas del flujo COMPLETO del BoardController (T3.2 / SLAC-9), con el guard real y
// los repositorios reemplazados en memoria. Cubren el orden del ADR 0007:
//   401 (sin token / token invalido) -> 400 (entrada invalida) -> 403 (no es miembro)
//   -> 200 MOVED/BLOCKED / 404 (tarjeta inexistente).
//
// No usan PostgreSQL: se inyectan repositorios en memoria (patron de card_move_service.test.ts
// e items.test.ts). El guard se inyecta con un mapa de tokens de prueba conocido, en vez de
// depender de la variable de entorno DEV_AUTH_TOKENS.

// --- Identificadores de prueba (UUID validos) ---
const teamA = '0a000000-0000-4000-8000-00000000000a';
const anaId = '11111111-1111-1111-1111-111111111111'; // miembro del equipo A
const luisId = '22222222-2222-2222-2222-222222222222'; // NO miembro del equipo A
const cardSinSub = '0d000000-0000-4000-8000-000000000001'; // tarjeta sin subtareas
const cardBloqueada = '0d000000-0000-4000-8000-000000000002'; // padre con 2 subtareas pendientes
const cardInexistente = '0d000000-0000-4000-8000-000000000999';

const path = (card: string) => `/api/teams/${teamA}/cards/${card}/move`;

// Tokens de desarrollo para el guard: tok-ana -> Ana, tok-luis -> Luis.
const devTokens = new Map<string, string>([
  ['tok-ana', anaId],
  ['tok-luis', luisId],
]);

// --- Repositorio de membresias en memoria: solo Ana es miembro del equipo A ---
class InMemoryMembershipRepository implements MembershipRepository {
  async findMembership(userId: string, teamId: string): Promise<Membership | null> {
    if (userId === anaId && teamId === teamA) {
      return { id: 'm1', userId: anaId, teamId: teamA, isAdmin: false, joinedAt: new Date().toISOString() };
    }
    return null; // cualquier otro (incluido Luis) no es miembro
  }
}

// --- Repositorio de tarjetas en memoria: controla que responde el servicio real ---
function card(id: string, column: Column): Card {
  return { id, teamId: teamA, column, position: 1 };
}
class InMemoryCardRepository implements CardRepository {
  private cards = new Map<string, Card>();
  private children = new Map<string, Card[]>();
  constructor() {
    this.cards.set(cardSinSub, card(cardSinSub, Column.IN_PROGRESS));
    this.cards.set(cardBloqueada, card(cardBloqueada, Column.IN_PROGRESS));
    // la tarjeta bloqueada tiene 2 subtareas directas fuera de DONE
    this.children.set(cardBloqueada, [card('s1', Column.TO_DO), card('s2', Column.IN_PROGRESS)]);
  }
  async findById(teamId: string, cardId: string): Promise<Card | null> {
    const c = this.cards.get(cardId);
    if (!c || c.teamId !== teamId) return null;
    return c;
  }
  async findDirectSubtasks(cardId: string): Promise<Card[]> {
    return this.children.get(cardId) ?? [];
  }
  async updateColumn(): Promise<void> {
    // no-op: a estas pruebas les basta el MoveResult; no verifican persistencia aqui
  }
}

let app: INestApplication;

async function buildApp(): Promise<INestApplication> {
  const fakeDb = {
    check: async () => ({ database: 'test', user: 'test', serverTime: new Date().toISOString() }),
  };

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DbService)
    .useValue(fakeDb)
    .overrideProvider(cardRepositoryToken)
    .useValue(new InMemoryCardRepository())
    .overrideProvider(membershipRepositoryToken)
    .useValue(new InMemoryMembershipRepository())
    // el guard real, pero con tokens de prueba conocidos (no depende del entorno)
    .overrideGuard(DevAuthGuard)
    .useValue(new DevAuthGuard(devTokens))
    .compile();

  app = moduleRef.createNestApplication({ logger: false });
  await app.init();
  return app;
}

afterEach(async () => {
  await app?.close();
});

describe('BoardController - autenticacion (401, guard)', () => {
  it('sin token responde 401 UNAUTHENTICATED', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server).patch(path(cardSinSub)).send({ targetColumn: 'IN_PROGRESS', position: 1 });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHENTICATED');
  });

  it('token invalido responde 401', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardSinSub))
      .set('Authorization', 'Bearer token-malo')
      .send({ targetColumn: 'IN_PROGRESS', position: 1 });
    expect(res.status).toBe(401);
  });
});

describe('BoardController - validacion de entrada (400, con token valido de Ana)', () => {
  const casos: Array<{ nombre: string; card?: string; body: unknown }> = [
    { nombre: 'columna "toString"', body: { targetColumn: 'toString', position: 1 } },
    { nombre: 'columna "ARCHIVADA"', body: { targetColumn: 'ARCHIVADA', position: 1 } },
    { nombre: 'position 0', body: { targetColumn: 'DONE', position: 0 } },
    { nombre: 'position 1.5', body: { targetColumn: 'DONE', position: 1.5 } },
    { nombre: 'position 2147483648', body: { targetColumn: 'DONE', position: 2147483648 } },
    { nombre: 'sin position', body: { targetColumn: 'DONE' } },
    { nombre: 'sin targetColumn', body: { position: 1 } },
  ];
  for (const caso of casos) {
    it(`${caso.nombre} responde 400`, async () => {
      const server = (await buildApp()).getHttpServer();
      const res = await request(server)
        .patch(path(cardSinSub))
        .set('Authorization', 'Bearer tok-ana')
        .send(caso.body);
      expect(res.status).toBe(400);
    });
  }

  it('teamId que no es UUID responde 400', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(`/api/teams/equipo-a/cards/${cardSinSub}/move`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'DONE', position: 1 });
    expect(res.status).toBe(400);
  });

  it('cardId que no es UUID responde 400', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(`/api/teams/${teamA}/cards/123/move`)
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'DONE', position: 1 });
    expect(res.status).toBe(400);
  });
});

describe('BoardController - membresia (403)', () => {
  it('Luis (no es miembro) responde 403 ACCESS_DENIED', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardSinSub))
      .set('Authorization', 'Bearer tok-luis')
      .send({ targetColumn: 'IN_PROGRESS', position: 1 });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('ACCESS_DENIED');
  });

  it('entrada invalida de Luis responde 400 antes que 403 (orden ADR 0007)', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardSinSub))
      .set('Authorization', 'Bearer tok-luis')
      .send({ targetColumn: 'ARCHIVADA', position: 1 });
    expect(res.status).toBe(400); // la validacion va antes que la membresia
  });
});

describe('BoardController - movimiento con el servicio real (200, 404, Ana)', () => {
  it('Ana mueve a IN_PROGRESS responde 200 MOVED', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardSinSub))
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'IN_PROGRESS', position: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ outcome: 'MOVED', pendingCount: 0 });
  });

  it('Ana cierra una tarjeta sin subtareas: 200 MOVED', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardSinSub))
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'DONE', position: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ outcome: 'MOVED', pendingCount: 0 });
  });

  it('Ana intenta cerrar un padre con 2 subtareas pendientes: 200 BLOCKED, pendingCount 2 (RN-12)', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardBloqueada))
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'DONE', position: 1 });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ outcome: 'BLOCKED', pendingCount: 2 });
  });

  it('Ana sobre una tarjeta inexistente: 404', async () => {
    const server = (await buildApp()).getHttpServer();
    const res = await request(server)
      .patch(path(cardInexistente))
      .set('Authorization', 'Bearer tok-ana')
      .send({ targetColumn: 'DONE', position: 1 });
    expect(res.status).toBe(404);
  });
});
