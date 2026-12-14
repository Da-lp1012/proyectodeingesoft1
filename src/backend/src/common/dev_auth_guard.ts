import { CanActivate, ExecutionContext, Injectable, Optional, UnauthorizedException } from '@nestjs/common';
import { parseDevAuthTokens } from './dev_auth_tokens';

// Peticion con el userId que este guard deja disponible para el controlador.
// El controlador lo lee como request.userId (campo acordado para este incremento).
export interface RequestWithUser {
  headers: Record<string, unknown>;
  userId?: string;
}

// Guard de autenticacion TEMPORAL con tokens de desarrollo (ADR 0007). No es
// autenticacion real: ocupa el lugar del login hasta que exista el modulo Users (OQ-1).
//
// Lee la cabecera "Authorization: Bearer <token>", busca el token en el mapa que viene
// de DEV_AUTH_TOKENS y, si es valido, deja el userId en request.userId. Si no hay token,
// es invalido, o DEV_AUTH_TOKENS no esta definida, lanza 401 (UnauthorizedException).
//
// NO verifica membresia: eso lo hace el controlador despues de validar la entrada
// (ADR 0007), para que el 400 (entrada invalida) salga antes que el 403 (no es miembro).
//
// El mapa se lee del entorno al construir el guard. En los tests se puede pasar un mapa
// explicito para no depender de variables de entorno.
@Injectable()
export class DevAuthGuard implements CanActivate {
  private readonly tokens: Map<string, string>;

  // @Optional(): sin este decorador Nest intenta inyectar el parámetro y falla al
  // resolver el guard por DI. Marcarlo opcional deja que use el mapa del entorno cuando
  // nadie provee tokens, y que los tests pasen un mapa explícito.
  constructor(@Optional() tokens?: Map<string, string>) {
    this.tokens = tokens ?? parseDevAuthTokens(process.env.DEV_AUTH_TOKENS);
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const header = request.headers['authorization'];

    if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
      throw this.unauthenticated('Falta el token de autenticación');
    }

    const token = header.slice('Bearer '.length).trim();
    const userId = this.tokens.get(token);
    if (userId === undefined) {
      // Token no reconocido, o DEV_AUTH_TOKENS no definida (mapa vacio): nadie entra.
      throw this.unauthenticated('Token de autenticación inválido');
    }

    request.userId = userId; // el controlador lo lee de aqui para verificar membresia (403)
    return true;
  }

  // Lanza un 401 con el cuerpo { code: 'UNAUTHENTICATED', error } que exige el contrato
  // T3.1 (seccion 4.6, Propuesta P8). El filtro global deja pasar el cuerpo de una
  // HttpException tal cual, asi que el code llega al cliente.
  private unauthenticated(message: string): UnauthorizedException {
    return new UnauthorizedException({ code: 'UNAUTHENTICATED', error: message });
  }
}
