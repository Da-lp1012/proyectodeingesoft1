import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { NotFoundError } from './not_found_error';
import { ValidationError } from './validation_error';

// Tipo mínimo de la respuesta, para no depender de los tipos de express.
interface JsonResponse {
  status(code: number): { json(body: unknown): void };
}

// Único lugar donde los errores se convierten en respuestas HTTP:
// ValidationError -> 400, NotFoundError -> 404, HttpException -> su propio código, el resto -> 500.
@Catch()
export class AppExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AppExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<JsonResponse>();

    if (exception instanceof ValidationError) {
      // Cuerpo { code, error } igual que NotFoundError: el cliente decide por el code,
      // no por el texto (contrato T3.1).
      response.status(400).json({ code: exception.code, error: exception.message });
      return;
    }

    if (exception instanceof NotFoundError) {
      // Cuerpo { code, error } exigido por el contrato T3.1: el cliente decide por el code.
      response.status(404).json({ code: exception.code, error: exception.message });
      return;
    }

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      response.status(exception.getStatus()).json(typeof body === 'string' ? { error: body } : body);
      return;
    }

    // Detalles solo al log: al cliente no se le filtra información interna.
    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    response.status(500).json({ error: 'Error interno del servidor' });
  }
}
