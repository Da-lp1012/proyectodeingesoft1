import { ArgumentsHost, HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { AppExceptionFilter } from '../src/common/app_exception_filter';
import { NotFoundError } from '../src/common/not_found_error';
import { ValidationError } from '../src/common/validation_error';

// Arma un ArgumentsHost minimo que captura el status y el json con que responde el filtro.
function fakeHost(): { host: ArgumentsHost; result: { status?: number; body?: unknown } } {
  const result: { status?: number; body?: unknown } = {};
  const response = {
    status(code: number) {
      result.status = code;
      return {
        json(body: unknown) {
          result.body = body;
        },
      };
    },
  };
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  return { host, result };
}

describe('AppExceptionFilter', () => {
  const filter = new AppExceptionFilter();

  it('NotFoundError -> 404 con { code, error } (contrato T3.1)', () => {
    const { host, result } = fakeHost();
    filter.catch(new NotFoundError('CARD_NOT_FOUND', 'La tarjeta no existe'), host);
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ code: 'CARD_NOT_FOUND', error: 'La tarjeta no existe' });
  });

  it('ValidationError -> 400 con cuerpo { code, error }', () => {
    const { host, result } = fakeHost();
    filter.catch(new ValidationError('INVALID_INPUT', 'dato invalido'), host);
    expect(result.status).toBe(400);
    expect(result.body).toEqual({ code: 'INVALID_INPUT', error: 'dato invalido' });
  });

  it('HttpException conserva su propio codigo y su cuerpo', () => {
    const { host, result } = fakeHost();
    filter.catch(new HttpException('rechazado', 409), host);
    expect(result.status).toBe(409);
    // cuerpo string -> se envuelve como { error }
    expect(result.body).toEqual({ error: 'rechazado' });
  });

  it('HttpException con cuerpo objeto lo conserva tal cual', () => {
    const { host, result } = fakeHost();
    filter.catch(new HttpException({ code: 'X', error: 'y' }, 422), host);
    expect(result.status).toBe(422);
    expect(result.body).toEqual({ code: 'X', error: 'y' });
  });

  it('error desconocido -> 500 sin filtrar detalle', () => {
    const { host, result } = fakeHost();
    // silencia el logger.error para no ensuciar la salida del test
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    filter.catch(new Error('fallo interno con detalle sensible'), host);
    expect(result.status).toBe(500);
    expect(result.body).toEqual({ error: 'Error interno del servidor' });
  });
});
