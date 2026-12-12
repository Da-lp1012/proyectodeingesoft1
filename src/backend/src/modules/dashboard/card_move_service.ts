import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/not_found_error';
import { Column, MoveResult } from './card_model';
import { CompletionRule } from './completion_rule';
import { CardRepository, cardRepositoryToken } from './card_repository';

// Reglas de negocio de RF-ARB-07 (ADR 0003). No sabe de HTTP ni de SQL: depende de la
// interfaz CardRepository y de CompletionRule. Atiende la solicitud explicita de mover
// una tarjeta; cuando el destino es Hecho, aplica RN-12 antes de guardar.
//
// Supuesto (diseno 3.4): la validacion de la entrada y la membresia del equipo ya se
// hicieron antes de llegar aqui (en BoardController, frente de API). Este servicio no
// valida entrada ni membresia ni emite eventos de WebSocket.
//
// El bloqueo por RN-12 NO es un error: se devuelve como MoveResult.blocked(n) y el
// controlador lo traduce a HTTP 200 (diseno D1/D2, Propuesta P1 del contrato T3.1).
// El unico caso que lanza es la tarjeta inexistente (NotFoundError -> HTTP 404).
@Injectable()
export class CardMoveService {
  constructor(
    // @Inject explicito en los dos parametros: el proyecto corre con tsx (esbuild), que
    // no emite la metadata de tipos, asi que Nest no puede resolver las dependencias solo
    // por el tipo. Sin esto, la app no arranca al registrar el modulo (igual que en los
    // controladores del walking skeleton).
    @Inject(CompletionRule) private readonly rule: CompletionRule,
    @Inject(cardRepositoryToken) private readonly cards: CardRepository,
  ) {}

  // Devuelve MoveResult.success() si la tarjeta se movio, o MoveResult.blocked(n) si la
  // regla RN-12 lo impide (n = subtareas directas fuera de Hecho). Lanza NotFoundError
  // (-> 404) si la tarjeta no existe en el equipo.
  //
  // ATOMICIDAD (pendiente, Risk 2 / OQ-4): leer las subtareas y guardar el movimiento
  // deberian ser una sola operacion atomica. Mientras CardRepository/DbService no
  // ofrezcan transacciones (trabajo de T1.2), se acepta el riesgo en este incremento;
  // ver la nota en card_repository.ts.
  async moveCard(
    teamId: string,
    cardId: string,
    targetColumn: Column,
    position: number,
  ): Promise<MoveResult> {
    const card = await this.cards.findById(teamId, cardId);
    if (card === null) {
      // CARD_NOT_FOUND: no existe o es de otro equipo (RN-01, RN-06). No se guarda nada.
      // El code 'CARD_NOT_FOUND' es el del contrato T3.1; el filtro responde 404 { code, error }.
      throw new NotFoundError('CARD_NOT_FOUND', 'La tarjeta no existe');
    }

    // RF-KAN-04: la regla de cierre solo aplica al mover a Hecho. Otras columnas se guardan directo.
    if (targetColumn !== Column.DONE) {
      await this.cards.updateColumn(cardId, targetColumn, position);
      return MoveResult.success();
    }

    const subtasks = await this.cards.findDirectSubtasks(cardId);
    const pending = this.rule.countPending(subtasks); // 0 si la tarjeta no tiene subtareas
    if (pending > 0) {
      return MoveResult.blocked(pending); // RN-12: nada se guarda, el controlador responde 200
    }

    await this.cards.updateColumn(cardId, Column.DONE, position);
    return MoveResult.success();
  }
}
