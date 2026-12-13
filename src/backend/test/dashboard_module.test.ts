import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { Card, Column } from '../src/modules/dashboard/card_model';
import { CardMoveService } from '../src/modules/dashboard/card_move_service';
import { CompletionRule } from '../src/modules/dashboard/completion_rule';
import { CardRepository, cardRepositoryToken } from '../src/modules/dashboard/card_repository';

// Repositorio en memoria minimo para registrar el proveedor del token.
class InMemoryCardRepository implements CardRepository {
  async findById(): Promise<Card | null> {
    return null;
  }
  async findDirectSubtasks(): Promise<Card[]> {
    return [];
  }
  async updateColumn(): Promise<void> {
    /* no-op */
  }
}

// Comprueba que Nest puede construir CardMoveService resolviendo sus dependencias
// (CompletionRule por @Inject y el repositorio por el token). Esto falla si a algun
// parametro del constructor le falta @Inject, que es el caso real al correr con tsx.
describe('DashboardModule (inyeccion de dependencias)', () => {
  it('Nest construye CardMoveService con sus dependencias resueltas', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CompletionRule,
        CardMoveService,
        { provide: cardRepositoryToken, useClass: InMemoryCardRepository },
      ],
    }).compile();

    const service = moduleRef.get(CardMoveService);
    expect(service).toBeInstanceOf(CardMoveService);

    // La columna DONE con tarjeta inexistente ejercita la cadena completa (usa rule y repo).
    await expect(service.moveCard('equipoA', 'x', Column.DONE, 1)).rejects.toThrow();
    await moduleRef.close();
  });
});
