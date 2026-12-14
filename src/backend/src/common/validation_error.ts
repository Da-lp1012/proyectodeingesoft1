// Error de regla de negocio / entrada inválida. Vive aparte de HTTP: el servicio o el
// controlador lo lanza sin saber de códigos de estado, y el filtro de excepciones lo
// traduce a HTTP 400 con el cuerpo { code, error } que exige el contrato T3.1.
//
// Lleva un `code` (además del mensaje) para que el cliente decida cómo actuar según el
// code, no según el texto. En el flujo de RF-ARB-07 el code es 'INVALID_INPUT'; otros
// módulos pueden usar el suyo. El texto que ve el usuario lo arma la interfaz (RNF-USA-04).
export class ValidationError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}
