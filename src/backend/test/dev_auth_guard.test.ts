import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { DevAuthGuard, RequestWithUser } from '../src/common/dev_auth_guard';
import { parseDevAuthTokens } from '../src/common/dev_auth_tokens';

const anaId = '11111111-1111-1111-1111-111111111111';

// Arma un ExecutionContext minimo con la peticion dada, para no levantar toda la app.
function contextWith(request: RequestWithUser): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

function requestWith(authorization?: string): RequestWithUser {
  return { headers: authorization === undefined ? {} : { authorization } };
}

describe('DevAuthGuard', () => {
  const tokens = new Map<string, string>([['tok-ana', anaId]]);

  it('token válido -> deja request.userId y deja pasar', () => {
    const guard = new DevAuthGuard(tokens);
    const request = requestWith('Bearer tok-ana');
    expect(guard.canActivate(contextWith(request))).toBe(true);
    expect(request.userId).toBe(anaId);
  });

  it('sin cabecera Authorization -> 401', () => {
    const guard = new DevAuthGuard(tokens);
    expect(() => guard.canActivate(contextWith(requestWith()))).toThrow(UnauthorizedException);
  });

  it('cabecera sin "Bearer " -> 401', () => {
    const guard = new DevAuthGuard(tokens);
    expect(() => guard.canActivate(contextWith(requestWith('tok-ana')))).toThrow(
      UnauthorizedException,
    );
  });

  it('token no reconocido -> 401', () => {
    const guard = new DevAuthGuard(tokens);
    expect(() => guard.canActivate(contextWith(requestWith('Bearer tok-desconocido')))).toThrow(
      UnauthorizedException,
    );
  });

  it('sin DEV_AUTH_TOKENS (mapa vacío) -> ningún token sirve, 401', () => {
    const guard = new DevAuthGuard(new Map());
    expect(() => guard.canActivate(contextWith(requestWith('Bearer tok-ana')))).toThrow(
      UnauthorizedException,
    );
  });

  it('el 401 lleva el cuerpo { code: UNAUTHENTICATED, error } (contrato T3.1)', () => {
    const guard = new DevAuthGuard(tokens);
    try {
      guard.canActivate(contextWith(requestWith()));
      expect.unreachable('debió lanzar');
    } catch (e) {
      const body = (e as UnauthorizedException).getResponse();
      expect(body).toMatchObject({ code: 'UNAUTHENTICATED' });
    }
  });
});

describe('parseDevAuthTokens', () => {
  it('sin variable (undefined) -> mapa vacío', () => {
    expect(parseDevAuthTokens(undefined).size).toBe(0);
  });

  it('parsea varios pares token:uuid', () => {
    const map = parseDevAuthTokens(`tok-ana:${anaId},tok-luis:2-2-2`);
    expect(map.get('tok-ana')).toBe(anaId);
    expect(map.get('tok-luis')).toBe('2-2-2');
  });

  it('ignora pares mal formados (sin ":" o vacíos)', () => {
    const map = parseDevAuthTokens('sinseparador, :sinToken, tok-ok:uid, ');
    expect(map.size).toBe(1);
    expect(map.get('tok-ok')).toBe('uid');
  });
});
