import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT', 3000);
  const nodeEnv = configService.get<string>('NODE_ENV', 'development');

  // ── Global prefix & versioning ───────────────────────────────────────────
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  // ── CORS ─────────────────────────────────────────────────────────────────
  app.enableCors({
    origin: nodeEnv === 'production' ? false : true,
    credentials: true,
  });

  // ── Global pipes ─────────────────────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // ── Global filters ────────────────────────────────────────────────────────
  app.useGlobalFilters(new AllExceptionsFilter());

  // ── Global interceptors ───────────────────────────────────────────────────
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  // ── Swagger / OpenAPI ─────────────────────────────────────────────────────
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('SaaS Platform API')
      .setDescription(
        [
          '## Multi-Tenant SaaS Backend Platform',
          '',
          'Enterprise-grade NestJS backend demonstrating:',
          '- **Multi-Tenant Architecture** with RBAC',
          '- **Provider-Agnostic Integration Layer** (Strategy Pattern)',
          '- **Internal AI Contract API** — the AI engine never talks to Stripe directly',
          '- **BullMQ Background Jobs** for async data sync',
          '- **Complete Audit Trail** on all mutations',
          '',
          '### Quick Start',
          '1. `POST /api/v1/auth/login` with `owner@acme.com / Password123!`',
          '2. Copy the `accessToken` and click **Authorize** above',
          '3. `GET /api/v1/auth/me` to see your companies',
          '4. Use a `companyId` from the response for all company-scoped routes',
        ].join('\n'),
      )
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
        'access-token',
      )
      .addTag('Auth', 'Registration, login, token refresh')
      .addTag('Companies', 'Tenant-aware company management')
      .addTag('Integrations', 'Provider-agnostic integration layer (Stripe, Plaid…)')
      .addTag('Internal', 'Internal API contract for the AI engine')
      .addTag('Audit', 'Audit log access')
      .addTag('Jobs', 'BullMQ background job management')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: {
        persistAuthorization: true,
        tagsSorter: 'alpha',
        operationsSorter: 'method',
      },
    });

    console.log(`📖 Swagger docs: http://localhost:${port}/api/docs`);
  }

  await app.listen(port);
  console.log(`🚀 Application running on http://localhost:${port}/api`);
  console.log(`🌍 Environment: ${nodeEnv}`);
}

bootstrap();
