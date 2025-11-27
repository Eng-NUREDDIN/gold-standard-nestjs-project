# Implementation Instructions & Architecture Reference

## Document Purpose

This document serves as a comprehensive reference for the architecture patterns, configurations, and implementation details used in this NestJS project. It includes real code examples from the MICA Mobile Backend project that inspired this implementation.

**Last Updated**: November 27, 2025

---

## Table of Contents

1. [Core Application Setup](#core-application-setup)
2. [Security Configurations](#security-configurations)
3. [Database & Caching](#database--caching)
4. [Internationalization](#internationalization)
5. [Module Architecture](#module-architecture)
6. [API Patterns](#api-patterns)

---

## Core Application Setup

### Main Application Entry Point

The application uses **Fastify** instead of Express for better performance (2-3x faster).

**Key configurations in main.ts**:

```typescript
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { registerHelmet } from './core/http/helmet.plugin';
import { registerRateLimit } from './core/http/rate-limit.plugin';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fastifyCors from '@fastify/cors';

async function bootstrap() {
  // Create Fastify adapter with configuration
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({
      bodyLimit: 10485760, // 10MB
      trustProxy: true,
    }),
  );

  // Enable CORS
  await app.register(fastifyCors, {
    origin: process.env.CORS_ORIGINS?.split(',') || '*',
    credentials: true,
  });

  // Security: Helmet
  registerHelmet(app);

  // Security: Rate Limiting
  registerRateLimit(app);

  // File upload support
  await app.register(fastifyMultipart, {
    limits: {
      fileSize: 10485760, // 10MB
    },
  });

  // Static files
  await app.register(fastifyStatic, {
    root: join(__dirname, '..', 'uploads'),
    prefix: '/uploads/',
  });

  // Global validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // API versioning
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  // Swagger (non-production only)
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Gold Standard API')
      .setDescription('Production-ready NestJS API')
      .setVersion('1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(process.env.PORT || 3000, '0.0.0.0');
}

bootstrap();
```

**Why these choices?**

1. **Fastify over Express**: Better performance and schema validation
2. **bodyLimit 10MB**: Allows file uploads while preventing abuse
3. **trustProxy**: Required for rate limiting behind proxies (nginx, load balancer)
4. **ValidationPipe with transform**: Auto-transforms request data to DTO types
5. **whitelist & forbidNonWhitelisted**: Security - reject unknown properties

---

### Root Module Configuration

**app.module.ts structure**:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { PassportModule } from '@nestjs/passport';
import { I18nModule, QueryResolver, HeaderResolver, CookieResolver, AcceptLanguageResolver } from 'nestjs-i18n';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import * as path from 'path';
import configuration from './config/configuration';
import { validate } from './config/validation';

@Module({
  imports: [
    // Configuration with validation
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validate,
    }),

    // MongoDB with async configuration
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('mongo.uri'),
        maxPoolSize: 10,
        minPoolSize: 2,
        socketTimeoutMS: 45000,
      }),
      inject: [ConfigService],
    }),

    // Authentication
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // i18n with multiple resolvers
    I18nModule.forRoot({
      fallbackLanguage: 'en',
      loaderOptions: {
        path: path.join(__dirname, '/i18n/'),
        watch: true,
      },
      resolvers: [
        new QueryResolver(['lng', 'lang']),
        new HeaderResolver(['lng', 'x-custom-lang']),
        new CookieResolver(['lng']),
        AcceptLanguageResolver,
      ],
    }),

    // Redis caching (global)
    CacheModule.registerAsync({
      isGlobal: true,
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        store: await redisStore({
          socket: {
            host: configService.get<string>('redis.host'),
            port: configService.get<number>('redis.port'),
          },
          ttl: configService.get<number>('cache.ttl'),
        }),
      }),
      inject: [ConfigService],
    }),

    // Feature modules
    UsersModule,
    HealthModule,
  ],
})
export class AppModule {}
```

**Key patterns**:

1. **Global ConfigModule**: Configuration accessible everywhere
2. **Async factory pattern**: Database config loaded from ConfigService
3. **Connection pooling**: min 2, max 10 connections to MongoDB
4. **i18n resolvers chain**: Try query → header → cookie → Accept-Language
5. **Global cache**: All modules can inject CACHE_MANAGER

---

## Security Configurations

### Helmet Plugin (CRITICAL FIX)

**Problem**: Default Helmet configuration causes blank Swagger pages on HTTP-only dev servers when accessed from network devices (e.g., 192.168.x.x).

**Solution**: Dynamic HSTS configuration based on environment.

```typescript
// src/core/http/helmet.plugin.ts
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyHelmet from '@fastify/helmet';

export function registerHelmet(app: NestFastifyApplication) {
  const nodeEnv = process.env.NODE_ENV || 'development';

  app.register(fastifyHelmet, {
    // CRITICAL FIX: Disable HSTS in non-production
    // HSTS forces HTTPS which breaks HTTP-only dev servers
    hsts: nodeEnv === 'production' ? { maxAge: 31536000 } : false,
    
    // Also disable these in non-production
    crossOriginOpenerPolicy: 
      nodeEnv === 'production' ? { policy: 'same-origin' } : false,
    originAgentCluster: nodeEnv === 'production',

    // CSP disabled in development for Swagger
    contentSecurityPolicy: nodeEnv === 'production' ? undefined : false,
    
    global: true,
  });
}
```

**Why this matters**:

- HSTS tells browsers "always use HTTPS for this domain"
- Once set, browsers remember this for `maxAge` seconds
- On HTTP-only dev servers (common for 192.168.x.x), this causes:
  - Blank pages
  - ERR_SSL_PROTOCOL_ERROR
  - Unable to access Swagger
- Solution: Only enable HSTS in production with proper SSL

---

### Rate Limiting

**Two-tier rate limiting strategy**:

```typescript
// src/core/http/rate-limit.plugin.ts
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyRateLimit from '@fastify/rate-limit';

export function registerRateLimit(app: NestFastifyApplication) {
  app.register(fastifyRateLimit, {
    global: true,
    max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
    timeWindow: '1 minute',
    allowList: ['127.0.0.1', '::1'], // Localhost always allowed
    errorResponseBuilder: (request, context) => {
      return {
        statusCode: 429,
        error: 'Too Many Requests',
        message: `Rate limit exceeded. Try again in ${context.after}.`,
        expiresIn: Math.ceil(context.after / 1000),
      };
    },
  });
}

// Stricter rate limit for auth endpoints
export const strictRateLimit = {
  max: 10,
  timeWindow: '1 minute',
};

// Very strict for authentication
export const authRateLimit = {
  max: 5,
  timeWindow: '1 minute',
};
```

**Usage in controllers**:

```typescript
import { RateLimit } from '@fastify/rate-limit';

@Controller('auth')
export class AuthController {
  @Post('login')
  @RateLimit({ max: 5, timeWindow: '1 minute' })
  async login(@Body() loginDto: LoginDto) {
    // Login logic
  }
}
```

---

### Structured Logging with Pino

**Why Pino?**
- Fastest JSON logger for Node.js
- Built-in request serializers
- Redaction support for sensitive data
- Production-ready

```typescript
// src/core/http/pino.logger.ts
import { LoggerModule } from 'nestjs-pino';

export const PinoLoggerConfig = LoggerModule.forRoot({
  pinoHttp: {
    level: process.env.LOG_LEVEL || 'info',
    
    // Redact sensitive data
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.body.password',
        'req.body.token',
        'res.headers["set-cookie"]',
      ],
      censor: '[REDACTED]',
    },

    // Custom serializers
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url,
          query: req.query,
          params: req.params,
          remoteAddress: req.ip,
          userAgent: req.headers['user-agent'],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },

    // Ignore health checks
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },

    // Custom log levels per status code
    customSuccessMessage: (req, res) => {
      return `${req.method} ${req.url} ${res.statusCode}`;
    },
    customErrorMessage: (req, res, error) => {
      return `${req.method} ${req.url} ${res.statusCode} - ${error.message}`;
    },

    // Development: pretty print
    transport:
      process.env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty', options: { colorize: true } }
        : undefined,
  },
});
```

**Log output example**:

```json
{
  "level": 30,
  "time": 1700000000000,
  "pid": 12345,
  "hostname": "api-server",
  "req": {
    "id": "req-123",
    "method": "POST",
    "url": "/api/v1/users",
    "remoteAddress": "192.168.1.100"
  },
  "res": {
    "statusCode": 201
  },
  "responseTime": 45,
  "msg": "POST /api/v1/users 201"
}
```

---

## Database & Caching

### MongoDB Configuration

**Environment-based configuration**:

```typescript
// src/config/configuration.ts
export default () => ({
  mongo: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/app',
  },
});
```

**Schema with indexes**:

```typescript
// Example: user.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, select: false }) // Exclude from queries by default
  password: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Indexes for performance
UserSchema.index({ email: 1 }); // Unique queries
UserSchema.index({ createdAt: -1 }); // Sort optimization
UserSchema.index({ name: 'text' }); // Full-text search
```

**Repository pattern**:

```typescript
// users.repository.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from './user.schema';
import { UserEntity } from '../../core/domain/entities/user.entity';

@Injectable()
export class UsersRepository {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {}

  async create(data: any): Promise<UserEntity> {
    try {
      const user = new this.userModel(data);
      await user.save();
      return this.toEntity(user);
    } catch (error) {
      if (error.code === 11000) { // Duplicate key
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }
  }

  async findById(id: string): Promise<UserEntity> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return this.toEntity(user);
  }

  async findAll(skip: number, limit: number): Promise<UserEntity[]> {
    const users = await this.userModel
      .find()
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 })
      .exec();
    
    return users.map(user => this.toEntity(user));
  }

  async count(): Promise<number> {
    return this.userModel.countDocuments();
  }

  // Map database document to domain entity
  private toEntity(user: any): UserEntity {
    return new UserEntity(
      user._id.toString(),
      user.email,
      user.name,
      user.createdAt,
      user.updatedAt,
    );
  }
}
```

**Key patterns**:

1. **toEntity() method**: Converts Mongoose documents to domain entities
2. **Error handling**: Catch MongoDB errors and convert to HTTP exceptions
3. **Select false on password**: Prevent accidental password leaks
4. **Indexes**: Always add indexes for frequently queried fields

---

### Redis Caching Strategy

**Cache module configuration**:

```typescript
// src/shared/cache/cache.module.ts
import { Module, Global } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { redisStore } from 'cache-manager-redis-yet';

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        store: await redisStore({
          socket: {
            host: configService.get<string>('redis.host'),
            port: configService.get<number>('redis.port'),
          },
          ttl: configService.get<number>('cache.ttl') || 3600,
        }),
      }),
      inject: [ConfigService],
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
```

**Using cache in services**:

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class UsersService {
  constructor(
    @Inject(CACHE_MANAGER) private cache: Cache,
    private repository: UsersRepository,
  ) {}

  async findById(id: string) {
    const cacheKey = `user:${id}`;
    
    // Check cache
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Query database
    const user = await this.repository.findById(id);
    
    // Store in cache (1 hour)
    await this.cache.set(cacheKey, user, 3600);
    
    return user;
  }

  async update(id: string, data: any) {
    const user = await this.repository.update(id, data);
    
    // Invalidate cache
    await this.cache.del(`user:${id}`);
    
    return user;
  }
}
```

**Cache invalidation patterns**:

```typescript
// Single key
await this.cache.del(`user:${id}`);

// Multiple keys
await this.cache.del(`user:${id}`, `user:list:1`);

// Clear all (careful!)
await this.cache.reset();

// Get with fallback
const value = await this.cache.wrap(
  'expensive-operation',
  async () => await this.computeExpensiveValue(),
  3600, // TTL
);
```

---

## Internationalization

### i18n Configuration

**Multi-resolver setup** (priority order):

1. Query parameter: `?lng=ar`
2. Request header: `lng: ar`
3. Cookie: `lng=ar`
4. Accept-Language header: `Accept-Language: ar`

```typescript
// app.module.ts
I18nModule.forRoot({
  fallbackLanguage: 'en',
  loaderOptions: {
    path: path.join(__dirname, '/i18n/'),
    watch: true, // Hot reload in development
  },
  resolvers: [
    new QueryResolver(['lng', 'lang']),
    new HeaderResolver(['lng', 'x-custom-lang']),
    new CookieResolver(['lng']),
    AcceptLanguageResolver,
  ],
}),
```

### Translation Files Organization

```
i18n/
├── en/
│   ├── general.json      # Common messages
│   ├── errors.json       # Error messages
│   └── users.json        # Users module
└── ar/
    └── ... (same structure)
```

**Example translation files**:

```json
// i18n/en/users.json
{
  "created": "User created successfully",
  "updated": "User updated successfully",
  "deleted": "User deleted successfully",
  "notFound": "User not found"
}
```

```json
// i18n/ar/users.json
{
  "created": "تم إنشاء المستخدم بنجاح",
  "updated": "تم تحديث المستخدم بنجاح",
  "deleted": "تم حذف المستخدم بنجاح",
  "notFound": "المستخدم غير موجود"
}
```

### Using i18n in Controllers

```typescript
import { I18n, I18nContext } from 'nestjs-i18n';

@Controller({ path: 'users', version: '1' })
export class UsersController {
  @Post()
  async create(
    @Body() createUserDto: CreateUserDto,
    @I18n() i18n: I18nContext,
  ) {
    const user = await this.repository.create(createUserDto);
    return {
      message: await i18n.t('users.created'),
      data: user,
    };
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @I18n() i18n: I18nContext,
  ) {
    try {
      return await this.repository.findById(id);
    } catch (error) {
      throw new NotFoundException(await i18n.t('users.notFound'));
    }
  }
}
```

**Testing with curl**:

```bash
# English (default)
curl http://localhost:3000/api/v1/users

# Arabic via query
curl http://localhost:3000/api/v1/users?lng=ar

# Arabic via header
curl -H "lng: ar" http://localhost:3000/api/v1/users
```

---

## Module Architecture

### Hexagonal Architecture Structure

```
modules/
└── users/
    ├── users.module.ts              # Module definition
    │
    ├── core/                        # Core business logic
    │   ├── domain/                  # Business entities
    │   │   └── entities/
    │   │       └── user.entity.ts
    │   │
    │   └── application/             # Use cases & DTOs
    │       └── dto/
    │           ├── create-user.dto.ts
    │           ├── update-user.dto.ts
    │           └── user-response.dto.ts
    │
    └── infrastructure/              # External concerns
        ├── controllers/             # HTTP layer
        │   └── users.controller.ts
        │
        └── mongoose/                # Database layer
            ├── user.schema.ts
            └── users.repository.ts
```

### Domain Layer (Pure Business Logic)

```typescript
// core/domain/entities/user.entity.ts
export class UserEntity {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date,
  ) {}

  // Business logic methods
  isNewUser(): boolean {
    if (!this.createdAt) return true;
    const daysSinceCreation = 
      (Date.now() - this.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    return daysSinceCreation < 7;
  }

  getDisplayName(): string {
    return this.name || this.email.split('@')[0];
  }

  // Domain validation
  canBeDeleted(): boolean {
    // Business rule: Can't delete very new users
    return !this.isNewUser();
  }
}
```

**Key principles**:

- ✅ No framework dependencies
- ✅ Pure TypeScript classes
- ✅ Business logic only
- ✅ Immutable (readonly properties)

---

### Application Layer (DTOs & Validation)

```typescript
// core/application/dto/create-user.dto.ts
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'User email address',
  })
  @IsEmail({}, { message: 'Invalid email format' })
  email: string;

  @ApiProperty({
    example: 'John Doe',
    description: 'User full name',
    minLength: 2,
    maxLength: 100,
  })
  @IsString()
  @MinLength(2, { message: 'Name must be at least 2 characters' })
  @MaxLength(100, { message: 'Name must not exceed 100 characters' })
  name: string;

  @ApiProperty({
    example: 'SecurePassword123',
    description: 'User password',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  password: string;
}
```

```typescript
// core/application/dto/user-response.dto.ts
import { Exclude, Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  email: string;

  @ApiProperty()
  @Expose()
  name: string;

  @Exclude() // Never expose password
  password: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}
```

**Benefits**:

- Automatic validation
- Type safety
- Auto-generated Swagger docs
- Security (exclude sensitive fields)

---

### Infrastructure Layer

**Controller**:

```typescript
// infrastructure/controllers/users.controller.ts
import { 
  Controller, Get, Post, Put, Delete, Body, Param, Query,
  HttpCode, HttpStatus, UseInterceptors, ClassSerializerInterceptor,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { I18n, I18nContext } from 'nestjs-i18n';
import { UsersRepository } from '../mongoose/users.repository';
import { CreateUserDto } from '../../core/application/dto/create-user.dto';
import { UpdateUserDto } from '../../core/application/dto/update-user.dto';
import { UserResponseDto } from '../../core/application/dto/user-response.dto';
import { createPaginatedResponse, normalizePaginationParams } from '@core/common/pagination';

@ApiTags('Users')
@Controller({ path: 'users', version: '1' })
@UseInterceptors(ClassSerializerInterceptor)
export class UsersController {
  constructor(private readonly repository: UsersRepository) {}

  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, type: UserResponseDto })
  async create(
    @Body() createUserDto: CreateUserDto,
    @I18n() i18n: I18nContext,
  ) {
    const user = await this.repository.create(createUserDto);
    return {
      message: await i18n.t('users.created'),
      data: user,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get all users with pagination' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    const { normalizedPage, normalizedLimit, skip } = 
      normalizePaginationParams(page, limit);

    const [users, total] = await Promise.all([
      this.repository.findAll(skip, normalizedLimit),
      this.repository.count(),
    ]);

    return createPaginatedResponse(users, total, normalizedPage, normalizedLimit);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  async findOne(@Param('id') id: string) {
    return this.repository.findById(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update user' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @I18n() i18n: I18nContext,
  ) {
    const user = await this.repository.update(id, updateUserDto);
    return {
      message: await i18n.t('users.updated'),
      data: user,
    };
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user' })
  async remove(@Param('id') id: string) {
    await this.repository.delete(id);
  }
}
```

**Module Registration**:

```typescript
// users.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './infrastructure/mongoose/user.schema';
import { UsersRepository } from './infrastructure/mongoose/users.repository';
import { UsersController } from './infrastructure/controllers/users.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [UsersController],
  providers: [UsersRepository],
  exports: [UsersRepository], // Export for use in other modules
})
export class UsersModule {}
```

---

## API Patterns

### Pagination Helper

```typescript
// src/core/common/pagination.ts
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export function createPaginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export function normalizePaginationParams(
  page: number | string,
  limit: number | string,
  maxLimit = 100,
) {
  const normalizedPage = Math.max(1, Number(page) || 1);
  const normalizedLimit = Math.min(
    maxLimit,
    Math.max(1, Number(limit) || 10),
  );
  const skip = (normalizedPage - 1) * normalizedLimit;

  return { normalizedPage, normalizedLimit, skip };
}
```

### Global Exception Filter

```typescript
// src/core/common/exceptions.filter.ts
import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.message
        : 'Internal server error';

    const errorResponse = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      ...(exception instanceof HttpException &&
        exception.getResponse()['errors'] && {
          errors: exception.getResponse()['errors'],
        }),
    };

    // Log error with details
    this.logger.error(
      `${request.method} ${request.url} ${status} - ${message}`,
      exception instanceof Error ? exception.stack : '',
    );

    response.status(status).send(errorResponse);
  }
}
```

### Response Interceptor

```typescript
// src/core/common/response.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Response<T> {
  status: string;
  data: T;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Response<T>> {
    return next.handle().pipe(
      map(data => ({
        status: 'success',
        data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
```

---

## Summary

This implementation reference provides:

1. **Production-ready configurations** for Fastify, MongoDB, Redis
2. **Critical security fixes** (Helmet HSTS for development)
3. **Clean architecture patterns** (Hexagonal/Ports & Adapters)
4. **Best practices** from real-world MICA project
5. **Reusable patterns** for pagination, caching, error handling
6. **i18n integration** with multiple language resolvers

Use these patterns as references when building new features or modules. All code is battle-tested and follows NestJS best practices.

---

**Maintained By**: NourEddin  
**Project**: Gold Standard NestJS  
**Version**: 1.0.0
