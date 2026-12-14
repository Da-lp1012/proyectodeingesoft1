import { Inject, Injectable } from '@nestjs/common';
import { Card, Column } from './card_model';
import { CardNode, CardTreeRow } from './card_tree_model';
import { CardTreeRepository, cardTreeRepositoryToken } from './card_tree_repository';
import { CompletionRule } from './completion_rule';

// Orden fijo de las columnas (contrato T3.1, Sección 6.4). Es explícito y no alfabético: en la
// base las columnas se llaman por_hacer, en_progreso y hecho, y ordenadas por texto quedarían
// en otra secuencia.
const columnOrder: Record<Column, number> = {
  [Column.TO_DO]: 0,
  [Column.IN_PROGRESS]: 1,
  [Column.DONE]: 2,
};

// Orden determinista de la respuesta (Sección 6.4): columna, luego posición ascendente y, como
// desempate, el id. Hace falta el desempate porque las posiciones pueden repetirse dentro de una
// columna (Sección 7.3). El id es un UUID en minúsculas, así que comparar texto equivale al
// orden de PostgreSQL y no depende de la configuración regional.
function compareNodes(a: CardNode, b: CardNode): number {
  if (a.column !== b.column) return columnOrder[a.column] - columnOrder[b.column];
  if (a.position !== b.position) return a.position - b.position;
  if (a.id === b.id) return 0;
  return a.id < b.id ? -1 : 1;
}

// Consulta del árbol de tarjetas de un equipo (RF-ARB-07, contrato T3.1 Sección 6; P4).
//
// Calcula `pendingChildrenCount` de cada tarjeta reutilizando CompletionRule.countPending, la
// misma regla que aplica RN-12 al cerrar: así "subtarea pendiente" tiene una sola definición y el
// árbol no puede contradecir al bloqueo de cierre si esa definición cambia (Open Question 3 de
// RF-ARB-07). Tampoco se calcula en SQL ni en el controlador (Sección 10.1).
//
// No sabe de HTTP ni de SQL. Supuesto, igual que CardMoveService: la validación de la entrada y
// la membresía del equipo ya las hizo el controlador antes de llamar aquí.
@Injectable()
export class CardTreeService {
  constructor(
    // @Inject explícito en los dos parámetros por la misma razón que en CardMoveService: con tsx
    // no se emite la metadata de tipos y Nest no puede resolverlos solo por el tipo.
    @Inject(CompletionRule) private readonly rule: CompletionRule,
    @Inject(cardTreeRepositoryToken) private readonly cards: CardTreeRepository,
  ) {}

  // Devuelve la lista plana de nodos del equipo, con la jerarquía expresada solo por `parentId`.
  // Lista vacía si el equipo no tiene tarjetas. No modifica lo que devuelve el repositorio.
  async getTree(teamId: string): Promise<CardNode[]> {
    const rows = await this.cards.findTreeRowsByTeam(teamId);

    // Agrupa por padre una sola vez (O(n)). Cada tarjeta queda en el grupo de su padre directo y
    // en ningún otro, así que una nieta nunca entra en el grupo de su abuela. No hay recorrido
    // recursivo: un ciclo o un padre ausente en los datos no puede causar un bucle infinito.
    const childrenOf = new Map<string, Card[]>();
    for (const row of rows) {
      if (row.parentId === null) continue;
      const siblings = childrenOf.get(row.parentId) ?? [];
      siblings.push(this.asCard(teamId, row));
      childrenOf.set(row.parentId, siblings);
    }

    const nodes = rows.map(
      (row): CardNode => ({
        id: row.id,
        parentId: row.parentId,
        title: row.title,
        column: row.column,
        position: row.position,
        // Se calcula para todas las tarjetas, también las que están en DONE (Sección 5.5).
        pendingChildrenCount: this.rule.countPending(childrenOf.get(row.id) ?? []),
      }),
    );

    // El orden se aplica aquí y no en el controlador (Sección 6.4). `nodes` es un arreglo nuevo,
    // así que ordenarlo no altera el del repositorio.
    return nodes.sort(compareNodes);
  }

  // CompletionRule trabaja con `Card` (columna incluida), no con filas de lectura. Se adapta la
  // fila a `Card` en lugar de cambiar la regla o ampliar `Card`. Todas las filas son del equipo
  // consultado (el repositorio filtra por equipo), así que su equipo es `teamId`.
  private asCard(teamId: string, row: CardTreeRow): Card {
    return { id: row.id, teamId, column: row.column, position: row.position };
  }
}
