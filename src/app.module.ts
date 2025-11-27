/**
 * Root Application Module
 * Wires all modules together with dependency injection
 * Implements Hexagonal Architecture with Modular Monolith pattern
 */
import { Module, DynamicModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { LoggerModule } from 'nestjs-pino';
import {
  I18nModule,
  HeaderResolver,
  I18nJsonLoader,
  QueryResolver,
  CookieResolver,
} from 'nestjs-i18n';
import * as path from 'path';

// Configuration
import configuration from './config/configuration';
import { validate } from './config/validation';

// Shared modules
import { CacheModule } from './shared/cache/cache.module';
import { HealthModule } from './shared/health/health.module';

// Feature modules
import { UsersModule } from './modules/users/users.module';

// Pino logger config
import { getPinoConfig } from './core/http/pino.logger';

@Module({})
export class AppModule {
  static forRoot(): DynamicModule {
    return {
      module: AppModule,
      imports: [
        // Configuration - Global access to environment variables
        ConfigModule.forRoot({
          isGlobal: true,
          load: [configuration],
          validate,
          cache: true,
        }),

        // Structured Logging with Pino
        LoggerModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => getPinoConfig(configService),
        }),

        // MongoDB Database Connection
        MongooseModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            uri: configService.get<string>('mongo.uri'),
            // Connection pool settings
            maxPoolSize: 10,
            minPoolSize: 2,
            socketTimeoutMS: 45000,
            serverSelectionTimeoutMS: 5000,
            // Retry writes
            retryWrites: true,
            retryReads: true,
          }),
        }),

        // JWT Authentication Strategy
        PassportModule.register({ defaultStrategy: 'jwt' }),

        // Internationalization (i18n)
        // Supports multiple language resolvers:
        // 1. Query parameter: ?lng=en or ?l=ar
        // 2. Custom header: lng: en
        // 3. Cookie: language cookie
        // 4. Accept-Language header
        I18nModule.forRoot({
          fallbackLanguage: 'en',
          loader: I18nJsonLoader,
          loaderOptions: {
            path: path.join(__dirname, '/i18n/'),
            watch: true,
          },
          resolvers: [
            new QueryResolver(['lng', 'l']), // Query params: ?lng=en
            new HeaderResolver(['lng']), // Custom header: lng: ar
            new CookieResolver(), // Cookie resolver
            { use: HeaderResolver, options: ['accept-language'] }, // Accept-Language header
          ],
        }),

        // Shared infrastructure modules
        CacheModule, // Redis-backed caching
        HealthModule, // Health checks and metrics

        // Feature modules - Add your business modules here
        UsersModule, // Example user management module
      ],
      providers: [],
      exports: [],
    };
  }
}
