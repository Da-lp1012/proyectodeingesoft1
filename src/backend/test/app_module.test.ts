import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { AppModule } from '../src/app_module';
import { DbService } from '../src/db/db_service';
import { CardMoveService } from '../src/modules/dashboard/card_move_service';

// Verifica que la app completa arranca con el DashboardModule enganchado (T2.2): Nest
// debe resolver todas las dependencias, incluido CardMoveService con su CompletionRule
// y el PgCardRepository bajo el token. Se reemplaza DbService por un doble para no
// necesitar PostgreSQL (PgCardRepository lo recibe inyectado, no se conecta aqui).
describe('AppModule con DashboardModule (T2.2)', () => {
  it('el contexto de Nest se construye y CardMoveService queda resuelto', async () => {
    const fakeDb = {
      check: async () => ({ database: 'test', user: 'test', serverTime: new Date().toISOString() }),
      onModuleInit: async () => undefined,
      onModuleDestroy: async () => undefined,
      query: async () => ({ rows: [] }),
    };

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DbService)
      .useValue(fakeDb)
      .compile();

    const app = moduleRef.createNestApplication({ logger: false });
    await app.init();

    // Si DashboardModule no resolviera sus dependencias, init() habria fallado.
    expect(moduleRef.get(CardMoveService)).toBeInstanceOf(CardMoveService);

    await app.close();
  });
});
