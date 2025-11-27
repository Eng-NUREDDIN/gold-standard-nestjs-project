# Architecture Documentation

## Overview

This project implements **Hexagonal Architecture** (Ports & Adapters) combined with a **Modular Monolith** pattern. This architecture provides clean separation of concerns, testability, and the ability to scale to microservices when needed.

---

## Architecture Principles

### 1. Hexagonal Architecture (Ports & Adapters)

The application is organized in concentric layers:

```
┌─────────────────────────────────────────┐
│         Infrastructure Layer            │
│  (Controllers, Repositories, DB)        │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │     Application Layer             │ │
│  │   (Use Cases, DTOs)               │ │
│  │                                   │ │
│  │  ┌─────────────────────────────┐ │ │
│  │  │    Domain Layer             │ │ │
│  │  │  (Entities, Business Logic) │ │ │
│  │  └─────────────────────────────┘ │ │
│  └───────────────────────────────────┘ │
└─────────────────────────────────────────┘
```

**Key Principle**: Dependencies point inward. Domain has no dependencies.

---

### 2. Layer Responsibilities

#### Domain Layer (`core/domain/`)
- **Pure business logic**
- No framework dependencies
- Contains entities and value objects
- Business rules and validations

**Example**:
```typescript
// core/domain/entities/user.entity.ts
export class UserEntity {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly name: string,
  ) {}

  isValidEmail(): boolean {
    return this.email.includes('@');
  }
}
```

#### Application Layer (`core/application/`)
- **Use cases and DTOs**
- Orchestrates domain logic
- Defines input/output contracts
- No infrastructure dependencies

**Example**:
```typescript
// core/application/dto/create-user.dto.ts
export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  name: string;
}
```

#### Infrastructure Layer (`infrastructure/`)
- **External concerns**
- Database (Mongoose schemas)
- Controllers (HTTP/GraphQL)
- External APIs
- File systems

**Example**:
```typescript
// infrastructure/mongoose/user.schema.ts
@Schema()
export class User extends Document {
  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  name: string;
}
```

---

## Module Structure

Each feature module follows this structure:

```
modules/
└── users/
    ├── users.module.ts              # Module definition
    ├── core/
    │   ├── domain/
    │   │   └── entities/            # Business entities
    │   │       └── user.entity.ts
    │   └── application/
    │       └── dto/                 # Data Transfer Objects
    │           ├── create-user.dto.ts
    │           ├── update-user.dto.ts
    │           └── user-response.dto.ts
    └── infrastructure/
        ├── controllers/             # HTTP controllers
        │   └── users.controller.ts
        └── mongoose/                # Database layer
            ├── user.schema.ts
            └── users.repository.ts
```

---

## Dependency Rules

### ✅ Allowed Dependencies

```
Infrastructure → Application → Domain
     ↓               ↓
     ↓               ↓
     ↓──────────────→ (OK)
```

- Infrastructure CAN import from Application and Domain
- Application CAN import from Domain
- Domain CANNOT import from anywhere

### ❌ Forbidden Dependencies

```
Domain → Application  ❌
Domain → Infrastructure  ❌
Application → Infrastructure  ❌
```

---

## Technology Stack

### Core Framework
- **NestJS 10+**: Modular architecture framework
- **Fastify**: High-performance HTTP server (2-3x faster than Express)
- **TypeScript**: Type safety and modern JavaScript

### Database
- **MongoDB**: Document database
- **Mongoose**: ODM for MongoDB with schema validation

### Caching
- **Redis**: In-memory cache
- **cache-manager**: Unified caching interface

### Authentication
- **Passport-JWT**: JWT strategy for authentication
- **bcrypt**: Password hashing

### API Documentation
- **Swagger/OpenAPI**: Auto-generated API documentation
- **NestJS Swagger Plugin**: Automatic DTO decoration

### Logging
- **Pino**: Structured JSON logging
- **nestjs-pino**: NestJS integration

### Internationalization
- **nestjs-i18n**: Multi-language support

### Security
- **Helmet**: Security headers
- **Rate Limiting**: DDoS protection
- **CORS**: Cross-origin resource sharing

---

## Design Patterns

### 1. Repository Pattern

Abstracts data access logic:

```typescript
@Injectable()
export class UsersRepository {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<User>,
  ) {}

  async findById(id: string): Promise<UserEntity> {
    const user = await this.userModel.findById(id);
    return this.toEntity(user);
  }

  private toEntity(user: any): UserEntity {
    return new UserEntity(user._id, user.email, user.name);
  }
}
```

**Benefits**:
- Decouples business logic from database
- Easy to test with mocks
- Can swap database implementations

---

### 2. DTO Pattern

Validates and transforms input/output:

```typescript
export class CreateUserDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(2)
  name: string;
}
```

**Benefits**:
- Automatic validation
- Type safety
- Auto-generated Swagger docs

---

### 3. Dependency Injection

NestJS provides built-in DI:

```typescript
@Injectable()
export class UsersService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly cacheManager: Cache,
  ) {}
}
```

**Benefits**:
- Loose coupling
- Easy testing
- Lifecycle management

---

## Scaling Strategy

### Phase 1: Modular Monolith (Current)

All modules in one application:

```
┌─────────────────────────┐
│    NestJS Application   │
│  ┌───────┐  ┌─────────┐ │
│  │ Users │  │Products │ │
│  └───────┘  └─────────┘ │
│  ┌───────┐  ┌─────────┐ │
│  │Orders │  │Payments │ │
│  └───────┘  └─────────┘ │
└─────────────────────────┘
```

**Advantages**:
- Simple deployment
- No network latency between modules
- Easier development

---

### Phase 2: Microservices (Future)

Extract modules into separate services:

```
┌─────────┐  ┌──────────┐  ┌─────────┐
│  Users  │  │ Products │  │ Orders  │
│ Service │  │ Service  │  │ Service │
└────┬────┘  └────┬─────┘  └────┬────┘
     │            │             │
     └────────────┼─────────────┘
                  │
          ┌───────▼────────┐
          │  API Gateway   │
          └────────────────┘
```

**When to migrate**:
- Team size > 20 developers
- Module needs independent scaling
- Different deployment cycles needed
- Clear bounded contexts

---

## File Organization

```
src/
├── main.ts                    # Application entry point
├── app.module.ts              # Root module
│
├── config/                    # Configuration
│   ├── configuration.ts       # Environment variables
│   └── validation.ts          # Config validation
│
├── core/                      # Core infrastructure
│   ├── common/                # Shared utilities
│   │   ├── exceptions.filter.ts
│   │   ├── pagination.ts
│   │   └── response.interceptor.ts
│   └── http/                  # HTTP layer
│       ├── helmet.plugin.ts
│       ├── rate-limit.plugin.ts
│       └── pino.logger.ts
│
├── modules/                   # Feature modules
│   └── users/
│       ├── users.module.ts
│       ├── core/
│       │   ├── domain/
│       │   └── application/
│       └── infrastructure/
│
├── shared/                    # Shared modules
│   ├── cache/
│   ├── health/
│   └── database/
│
└── i18n/                      # Translations
    ├── en/
    └── ar/
```

---

## Testing Strategy

### Unit Tests
- Test domain logic in isolation
- Mock dependencies
- Fast execution

```typescript
describe('UserEntity', () => {
  it('should validate email', () => {
    const user = new UserEntity('1', 'test@example.com', 'Test');
    expect(user.isValidEmail()).toBe(true);
  });
});
```

### Integration Tests
- Test repository with real database
- Test API endpoints
- Use test containers

```typescript
describe('UsersController (e2e)', () => {
  it('should create user', () => {
    return request(app.getHttpServer())
      .post('/users')
      .send({ email: 'test@example.com', name: 'Test' })
      .expect(201);
  });
});
```

---

## Performance Considerations

### 1. Caching Strategy

```typescript
// Cache frequently accessed data
async getUser(id: string) {
  const cached = await this.cacheManager.get(`user:${id}`);
  if (cached) return cached;

  const user = await this.repository.findById(id);
  await this.cacheManager.set(`user:${id}`, user, 3600);
  return user;
}
```

### 2. Database Indexes

```typescript
// Add indexes for frequently queried fields
UserSchema.index({ email: 1 }); // Unique index
UserSchema.index({ createdAt: -1 }); // Sort index
UserSchema.index({ name: 'text' }); // Full-text search
```

### 3. Connection Pooling

```typescript
// Configure connection pool in app.module.ts
MongooseModule.forRoot(uri, {
  maxPoolSize: 10,
  minPoolSize: 2,
  socketTimeoutMS: 45000,
});
```

---

## Security Measures

1. **Input Validation**: All DTOs use class-validator
2. **Rate Limiting**: Prevent DDoS attacks
3. **Helmet**: Security headers (CSP, XSS protection)
4. **CORS**: Restrict cross-origin requests
5. **JWT**: Secure authentication
6. **Password Hashing**: bcrypt with salt rounds

---

## Monitoring & Observability

1. **Structured Logging**: JSON logs with Pino
2. **Health Checks**: Kubernetes-ready probes
3. **Request Tracing**: Automatic request ID tracking
4. **Error Tracking**: Global exception filter

---

## Best Practices

1. **Keep Domain Pure**: No framework dependencies in domain layer
2. **Single Responsibility**: Each module handles one feature
3. **Dependency Direction**: Always point inward
4. **Test Coverage**: Aim for >80% coverage
5. **Type Safety**: Use TypeScript strictly
6. **Documentation**: Update docs with code changes
