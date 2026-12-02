// Error de dominio: el recurso pedido no existe. Vive aparte de HTTP, igual que
// ValidationError: el servicio lo lanza sin saber de codigos de estado, y el filtro
// de excepciones (app_exception_filter.ts) lo traduce a 404.
//
// Se usa, por ejemplo, cuando CardMoveService recibe un cardId que no existe en el
// equipo (CARD_NOT_FOUND del contrato T3.1, que especifica HTTP 404). Una tarjeta de
// otro equipo tambien cae aqui: no se distingue de una inexistente (RN-01, RN-06).
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}
