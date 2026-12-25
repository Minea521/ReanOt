import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: any): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const { method, url, body, query, params } = request;
    const userAgent = request.get('user-agent') || '';
    const start = Date.now();

    // Log incoming request
    this.logger.log(
      `➜ ${method} ${url}${Object.keys(query).length > 0 ? ' ' + JSON.stringify(query) : ''}`,
    );
    if (body && Object.keys(body).length > 0) {
      this.logger.log(`  Body: ${JSON.stringify(body)}`);
    }
    if (Object.keys(params).length > 0) {
      this.logger.log(`  Params: ${JSON.stringify(params)}`);
    }

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - start;
        const status = response.statusCode;
        const statusColor =
          status >= 400 ? '❌' : status >= 300 ? '⚠️' : '✅';
        this.logger.log(
          `${statusColor} ${method} ${url} - ${status} (${duration}ms)`,
        );
      }),
      catchError((error) => {
        const duration = Date.now() - start;
        const status = error.status || 500;
        this.logger.error(
          `❌ ${method} ${url} - ${status} (${duration}ms) - ${error.message}`,
        );
        this.logger.error(`   Error Details: ${JSON.stringify(error)}`);
        throw error;
      }),
    );
  }
}
