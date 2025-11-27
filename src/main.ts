import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { registerHelmet } from './core/http/helmet.plugin';
import { registerRateLimit } from './core/http/rate-limit.plugin';
import { GlobalExceptionFilter } from './core/common/exceptions.filter';
import fastifyCors from '@fastify/cors';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import * as path from 'path';

/**
 * Bootstrap the NestJS application with Fastify
 * Production-ready setup with security, validation, and monitoring
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');

  // Create Fastify adapter with custom options
  const fastifyAdapter = new FastifyAdapter({
    logger: false, // Use Pino logger from NestJS
    bodyLimit: 10485760, // 10MB
    trustProxy: true,
  });

  // Create NestJS application
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule.forRoot(),
    fastifyAdapter,
    {
      bufferLogs: true,
      abortOnError: false,
    },
  );

  // Get config service
  const configService = app.get(ConfigService);
  const port = configService.get<number>('port', 3000);
  const nodeEnv = configService.get<string>('nodeEnv', 'development');
  const corsEnabled = configService.get<boolean>('cors.enabled', true);
  const corsOrigins = configService.get<string[]>('cors.origins', ['*']);

  // Global prefix for API versioning
  app.setGlobalPrefix(configService.get<string>('apiPrefix', 'api/v1'));

  // CORS - Enable cross-origin requests
  if (corsEnabled) {
    await app.register(fastifyCors as any, {
      origin: corsOrigins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    });
    logger.log(`CORS enabled for origins: ${corsOrigins.join(', ')}`);
  }

  // Security middleware (Helmet)
  await registerHelmet(app.getHttpAdapter().getInstance() as any);
  
  // Rate limiting
  await registerRateLimit(app.getHttpAdapter().getInstance() as any, configService);

  // File upload support
  await app.register(fastifyMultipart as any, {
    limits: {
      fileSize: configService.get<number>('upload.maxFileSize', 5 * 1024 * 1024), // 5MB default
    },
  });

  // Static file serving for uploads
  const uploadPath = configService.get<string>('upload.destination', './uploads');
  await app.register(fastifyStatic as any, {
    root: path.join(process.cwd(), uploadPath),
    prefix: '/uploads/',
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Swagger documentation (only in non-production)
  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Gold Standard API')
      .setDescription(
        'Production-ready NestJS API with Hexagonal Architecture, i18n, caching, and real-time features',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .addTag('Users', 'User management endpoints')
      .addTag('Health', 'Health check and metrics')
      .addServer('http://localhost:3000', 'Local Development')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  // Enable graceful shutdown
  app.enableShutdownHooks();

  // Start server
  await app.listen(port, '0.0.0.0');

  logger.log(`🚀 Gold Standard API running: http://localhost:${port}`);
  logger.log(`📝 Environment: ${nodeEnv}`);
  logger.log(`🔐 Auth: JWT with Bearer token`);
  logger.log(`📊 Health checks: /health, /ready`);
  logger.log(`🌍 i18n: Header-based language resolution`);
  logger.log(`💾 Cache: Redis-backed`);

  if (nodeEnv !== 'production') {
    logger.log(`📚 Swagger documentation: http://localhost:${port}/api/docs`);
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

bootstrap();
