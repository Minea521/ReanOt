import { setDefaultAutoSelectFamilyAttemptTimeout } from 'net';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { collectDefaultMetrics } from 'prom-client';
import { AppModule } from './app.module';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';

// Node tries each resolved address (IPv4, then IPv6) for only 250 ms by default. Servers abroad
// (e.g. Telegram in Europe) take longer than that to answer from Cambodia, and Docker has no IPv6
// route, so outgoing requests failed with ETIMEDOUT. Give each address attempt more time.
setDefaultAutoSelectFamilyAttemptTimeout(2000);

async function bootstrap() {
  collectDefaultMetrics({ prefix: 'reanot_' });

  const app = await NestFactory.create(AppModule);
  const port = process.env.PORT ?? 3000;

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new LoggingInterceptor());

  const defaultOrigins = [
    'https://reanot.com',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://localhost:8088',
    'http://127.0.0.1:8088',
    'http://localhost:8080',
    'http://127.0.0.1:8080',
  ];
  const configured = process.env.CORS_ORIGIN?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  /** In development, allow any browser origin (LAN IP, Podman Desktop URL, etc.) unless CORS_ORIGIN is set. */
  const openDev =
    process.env.NODE_ENV !== 'production' &&
    !configured?.length &&
    process.env.CORS_STRICT !== 'true';

  const corsOrigin = configured?.length ? configured : (openDev ? true : defaultOrigins);

  app.enableCors({ origin: corsOrigin, credentials: true });

  await app.listen(port, '0.0.0.0');
}
bootstrap();
