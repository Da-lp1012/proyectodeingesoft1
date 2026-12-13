// Error de dominio: el recurso pedido no existe. Vive aparte de HTTP, igual que
// ValidationError: el servicio lo lanza sin saber de codigos de estado, y el filtro
// de excepciones (app_exception_filter.ts) lo traduce a 404.
//
// Lleva un `code` (ademas del mensaje) porque el contrato T3.1 exige que el cuerpo del
// error sea { code, error }: el cliente decide como actuar segun el code, no segun el
// texto. Por ejemplo, un 404 puede ser CARD_NOT_FOUND (la tarjeta no existe) o una ruta
// inexistente; el code los distingue (contrato seccion 8.2). El texto que ve el usuario
// lo arma la interfaz a partir del code (RNF-USA-04).
//
// Se usa, por ejemplo, cuando CardMoveService recibe un cardId que no existe en el
// equipo (code 'CARD_NOT_FOUND'). Una tarjeta de otro equipo tambien cae aqui: no se
// distingue de una inexistente (RN-01, RN-06).
export class NotFoundError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'NotFoundError';
  }
}
