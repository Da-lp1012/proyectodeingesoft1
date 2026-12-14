import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { describe, expect, it } from 'vitest';
import { Card, Column } from '../src/modules/dashboard/card_model';
import { CardNode, CardTreeRow } from '../src/modules/dashboard/card_tree_model';
import {
  CardTreeRepository,
  cardTreeRepositoryToken,
} from '../src/modules/dashboard/card_tree_repository';
import { CardTreeService } from '../src/modules/dashboard/card_tree_service';
import { CompletionRule } from '../src/modules/dashboard/completion_rule';

// Repositorio en memoria: prueba el servicio sin PostgreSQL. Como el real, filtra por equipo y
// devuelve filas sin calcular nada; guarda con qué equipo lo consultaron.
class InMemoryCardTreeRepository implements CardTreeRepository {
  requestedTeams: string[] = [];

  constructor(private readonly rowsByTeam: Record<string, CardTreeRow[]>) {}

  async findTreeRowsByTeam(teamId: string): Promise<CardTreeRow[]> {
    this.requestedTeams.push(teamId);
    return this.rowsByTeam[teamId] ?? [];
  }
}

// CompletionRule espía: registra qué lista de subtareas recibió en cada llamada y devuelve un
// valor fijo, para comprobar que el servicio DELEGA el conteo y no lo recalcula por su cuenta.
class SpyCompletionRule extends CompletionRule {
  calls: Card[][] = [];

  constructor(private readonly fixed: number) {
    super();
  }

  override countPending(subtasks: Card[]): number {
    this.calls.push(subtasks);
    return this.fixed;
  }
}

const team = 'equipoA';

function row(
  id: string,
  parentId: string | null,
  column: Column,
  position = 1,
  title = `Tarjeta ${id}`,
): CardTreeRow {
  return { id, parentId, title, column, position };
}

function serviceFor(rows: CardTreeRow[], rule: CompletionRule = new CompletionRule()) {
  const repo = new InMemoryCardTreeRepository({ [team]: rows });
  return { service: new CardTreeService(rule, repo), repo };
}

function byId(nodes: CardNode[]): Map<string, CardNode> {
  return new Map(nodes.map((n) => [n.id, n]));
}

describe('CardTreeService.getTree: pendingChildrenCount (RF-ARB-07, P4)', () => {
  it('cuenta las subtareas directas fuera de Hecho', async () => {
    const { service } = serviceFor([
      row('P', null, Column.IN_PROGRESS),
      row('S1', 'P', Column.DONE),
      row('S2', 'P', Column.IN_PROGRESS),
      row('S3', 'P', Column.TO_DO),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('P')?.pendingChildrenCount).toBe(2);
  });

  it('no cuenta las nietas ni niveles inferiores (ejemplo A, B, C, D)', async () => {
    // A (TO_DO) -> B (DONE) y C (TO_DO); C -> D (TO_DO).
    const { service } = serviceFor([
      row('A', null, Column.TO_DO),
      row('B', 'A', Column.DONE),
      row('C', 'A', Column.TO_DO),
      row('D', 'C', Column.TO_DO),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('A')?.pendingChildrenCount).toBe(1); // solo C; D es nieta de A
    expect(nodes.get('B')?.pendingChildrenCount).toBe(0);
    expect(nodes.get('C')?.pendingChildrenCount).toBe(1); // D es hija directa de C
    expect(nodes.get('D')?.pendingChildrenCount).toBe(0);
  });

  it('una nieta pendiente no suma a la abuela aunque la hija esté en Hecho', async () => {
    // Misma situación que el contrato (Sección 6.6): S1 en DONE con una hija pendiente.
    const { service } = serviceFor([
      row('P', null, Column.IN_PROGRESS),
      row('S1', 'P', Column.DONE),
      row('N1', 'S1', Column.TO_DO),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('P')?.pendingChildrenCount).toBe(0);
    expect(nodes.get('S1')?.pendingChildrenCount).toBe(1);
  });

  it('informa los hijos pendientes de una tarjeta que está en Hecho', async () => {
    const { service } = serviceFor([
      row('P', null, Column.DONE),
      row('S1', 'P', Column.DONE),
      row('S2', 'P', Column.IN_PROGRESS),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('P')?.column).toBe(Column.DONE);
    expect(nodes.get('P')?.pendingChildrenCount).toBe(1);
  });

  it('da 0 a una tarjeta en Hecho cuyos hijos también están en Hecho', async () => {
    const { service } = serviceFor([
      row('P', null, Column.DONE),
      row('S1', 'P', Column.DONE),
      row('S2', 'P', Column.DONE),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('P')?.pendingChildrenCount).toBe(0);
  });

  it('da 0 a las hojas y a las tarjetas sin subtareas', async () => {
    const { service } = serviceFor([row('Q', null, Column.TO_DO), row('R', null, Column.DONE)]);
    const nodes = await service.getTree(team);

    expect(nodes.map((n) => n.pendingChildrenCount)).toEqual([0, 0]);
  });

  it('calcula cada tarjeta con sus propias subtareas en un bosque con varias raíces', async () => {
    const { service } = serviceFor([
      row('R1', null, Column.IN_PROGRESS),
      row('R1a', 'R1', Column.TO_DO),
      row('R1b', 'R1', Column.DONE),
      row('R1a1', 'R1a', Column.TO_DO),
      row('R1a2', 'R1a', Column.IN_PROGRESS),
      row('R2', null, Column.TO_DO),
      row('R2a', 'R2', Column.DONE),
      row('R3', null, Column.DONE),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('R1')?.pendingChildrenCount).toBe(1); // R1a
    expect(nodes.get('R1a')?.pendingChildrenCount).toBe(2); // R1a1 y R1a2
    expect(nodes.get('R2')?.pendingChildrenCount).toBe(0); // R2a en DONE
    expect(nodes.get('R3')?.pendingChildrenCount).toBe(0);
    expect(nodes.get('R1a1')?.pendingChildrenCount).toBe(0);
  });

  it('conserva parentId, título, columna y posición de cada fila', async () => {
    const { service } = serviceFor([
      row('P', null, Column.IN_PROGRESS, 3, 'Padre'),
      row('S', 'P', Column.TO_DO, 7, 'Hija'),
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.get('S')).toEqual({
      id: 'S',
      parentId: 'P',
      title: 'Hija',
      column: Column.TO_DO,
      position: 7,
      pendingChildrenCount: 0,
    });
  });

  it('un padre ausente o un ciclo en los datos no cuelga ni rompe la consulta', async () => {
    // El contrato obliga al servidor a no producir estos datos (Sección 6.3), pero la base no los
    // impide por sí sola. El servicio debe terminar y contar solo hijos directos.
    const { service } = serviceFor([
      row('O', 'GONE', Column.TO_DO), // su padre no está en la respuesta
      row('X', 'Y', Column.TO_DO),
      row('Y', 'X', Column.IN_PROGRESS), // ciclo X <-> Y
    ]);
    const nodes = byId(await service.getTree(team));

    expect(nodes.size).toBe(3);
    expect(nodes.get('O')?.pendingChildrenCount).toBe(0);
    expect(nodes.get('X')?.pendingChildrenCount).toBe(1);
    expect(nodes.get('Y')?.pendingChildrenCount).toBe(1);
  });
});

describe('CardTreeService.getTree: resultado y forma (contrato T3.1, Sección 6)', () => {
  it('devuelve [] si el equipo no tiene tarjetas', async () => {
    const { service } = serviceFor([]);

    await expect(service.getTree(team)).resolves.toEqual([]);
  });

  it('consulta el repositorio con el equipo pedido y no mezcla otros equipos', async () => {
    const repo = new InMemoryCardTreeRepository({
      equipoA: [row('A1', null, Column.TO_DO)],
      equipoB: [row('B1', null, Column.TO_DO), row('B2', 'B1', Column.TO_DO)],
    });
    const service = new CardTreeService(new CompletionRule(), repo);

    const nodes = await service.getTree('equipoB');

    expect(repo.requestedTeams).toEqual(['equipoB']);
    expect(nodes.map((n) => n.id).sort()).toEqual(['B1', 'B2']);
  });

  it('cada nodo tiene exactamente las seis propiedades del contrato, sin extras', async () => {
    // Una fila con una propiedad de más (por ejemplo, de una implementación del repositorio) no
    // debe filtrarse a la respuesta.
    const dirty = { ...row('P', null, Column.TO_DO), teamId: 'x', secreto: true } as CardTreeRow;
    const { service } = serviceFor([dirty]);

    const [node] = await service.getTree(team);

    expect(Object.keys(node).sort()).toEqual(
      ['column', 'id', 'parentId', 'pendingChildrenCount', 'position', 'title'].sort(),
    );
  });

  it('no modifica el arreglo que devuelve el repositorio', async () => {
    const rows = [
      row('b', null, Column.DONE, 2),
      row('a', null, Column.TO_DO, 1),
      row('c', 'a', Column.IN_PROGRESS, 1),
    ];
    const snapshot = JSON.parse(JSON.stringify(rows));
    const { service } = serviceFor(rows);

    await service.getTree(team);

    expect(rows).toEqual(snapshot);
    expect(rows.map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });
});

describe('CardTreeService.getTree: orden determinista (Sección 6.4)', () => {
  it('ordena por columna, luego posición ascendente y luego id', async () => {
    const { service } = serviceFor([
      row('c3', null, Column.DONE, 1),
      row('a2', null, Column.TO_DO, 2),
      row('b1', null, Column.IN_PROGRESS, 1),
      row('a1', null, Column.TO_DO, 1),
      row('a0', null, Column.TO_DO, 2), // misma posición que a2: desempata el id
      row('c1', null, Column.DONE, 1), // misma posición que c3: desempata el id
      row('c0', null, Column.DONE, 9),
    ]);

    const ids = (await service.getTree(team)).map((n) => n.id);

    expect(ids).toEqual(['a1', 'a0', 'a2', 'b1', 'c1', 'c3', 'c0']);
  });

  it('el orden no depende del que traiga el repositorio', async () => {
    const rows = [
      row('p', null, Column.IN_PROGRESS, 4),
      row('q', 'p', Column.TO_DO, 2),
      row('r', 'p', Column.DONE, 1),
      row('s', null, Column.TO_DO, 1),
      row('t', null, Column.TO_DO, 1),
    ];
    const reversed = [...rows].reverse();

    const forward = (await serviceFor(rows).service.getTree(team)).map((n) => n.id);
    const backward = (await serviceFor(reversed).service.getTree(team)).map((n) => n.id);

    // TO_DO: s y t (posición 1, desempata el id) y luego q (posición 2); después IN_PROGRESS y DONE.
    expect(forward).toEqual(['s', 't', 'q', 'p', 'r']);
    expect(backward).toEqual(forward);
  });

  it('un nodo hijo puede aparecer antes que su padre, y la jerarquía no depende del orden', async () => {
    const { service } = serviceFor([
      row('padre', null, Column.IN_PROGRESS, 1),
      row('hija', 'padre', Column.TO_DO, 1), // TO_DO va antes que IN_PROGRESS
    ]);

    const nodes = await service.getTree(team);

    expect(nodes.map((n) => n.id)).toEqual(['hija', 'padre']);
    expect(nodes[0].parentId).toBe('padre');
    expect(nodes[1].pendingChildrenCount).toBe(1);
  });
});

describe('CardTreeService.getTree: reutilización de CompletionRule (RN-12)', () => {
  it('delega el conteo en CompletionRule.countPending y usa su resultado', async () => {
    const rule = new SpyCompletionRule(42);
    const { service } = serviceFor(
      [row('P', null, Column.TO_DO), row('S', 'P', Column.TO_DO)],
      rule,
    );

    const nodes = await service.getTree(team);

    // Si el servicio contara por su cuenta, no devolvería el valor que fija la regla.
    expect(nodes.map((n) => n.pendingChildrenCount)).toEqual([42, 42]);
    expect(rule.calls.length).toBe(2); // una consulta a la regla por cada tarjeta
  });

  it('a la regla solo le llegan las subtareas directas de cada tarjeta', async () => {
    const rule = new SpyCompletionRule(0);
    const { service } = serviceFor(
      [
        row('A', null, Column.TO_DO),
        row('B', 'A', Column.DONE),
        row('C', 'A', Column.TO_DO),
        row('D', 'C', Column.TO_DO),
      ],
      rule,
    );

    await service.getTree(team);

    // Cada llamada recibe los ids de las hijas directas; ninguna recibe a D junto con A.
    const received = rule.calls.map((subtasks) => subtasks.map((s) => s.id).sort());
    expect(received).toContainEqual(['B', 'C']); // hijas directas de A
    expect(received).toContainEqual(['D']); // hija directa de C
    expect(received.filter((ids) => ids.length === 0).length).toBe(2); // B y D no tienen hijas
    expect(received.flat()).not.toContain('A');
    expect(received.some((ids) => ids.includes('D') && ids.includes('B'))).toBe(false);
  });

  it('la regla recibe tarjetas completas del equipo con la columna del dominio', async () => {
    const rule = new SpyCompletionRule(0);
    const { service } = serviceFor(
      [row('P', null, Column.IN_PROGRESS), row('S', 'P', Column.DONE, 5)],
      rule,
    );

    await service.getTree(team);

    const withChildren = rule.calls.find((subtasks) => subtasks.length > 0);
    expect(withChildren).toEqual([{ id: 'S', teamId: team, column: Column.DONE, position: 5 }]);
  });

  it('con la regla real, el árbol coincide con lo que RN-12 cuenta para cada tarjeta', async () => {
    const rows = [
      row('P', null, Column.IN_PROGRESS),
      row('S1', 'P', Column.DONE),
      row('S2', 'P', Column.IN_PROGRESS),
      row('S3', 'P', Column.TO_DO),
    ];
    const { service } = serviceFor(rows);
    const rule = new CompletionRule();
    const asCards = rows
      .filter((r) => r.parentId === 'P')
      .map((r): Card => ({ id: r.id, teamId: team, column: r.column, position: r.position }));

    const nodes = byId(await service.getTree(team));

    expect(nodes.get('P')?.pendingChildrenCount).toBe(rule.countPending(asCards));
  });
});

describe('CardTreeService (inyección de dependencias)', () => {
  it('Nest construye CardTreeService con CompletionRule y el repositorio por su token', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        CompletionRule,
        CardTreeService,
        {
          provide: cardTreeRepositoryToken,
          useValue: new InMemoryCardTreeRepository({
            [team]: [row('P', null, Column.TO_DO), row('S', 'P', Column.TO_DO)],
          }),
        },
      ],
    }).compile();

    const service = moduleRef.get(CardTreeService);
    const nodes = await service.getTree(team);

    expect(service).toBeInstanceOf(CardTreeService);
    expect(byId(nodes).get('P')?.pendingChildrenCount).toBe(1);
    await moduleRef.close();
  });
});
