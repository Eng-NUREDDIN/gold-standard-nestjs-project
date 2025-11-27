# Gold Standard NestJS Project - Getting Started

Welcome to the Gold Standard NestJS project! This guide will help you get up and running quickly.

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Project Overview](#project-overview)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Adding New Features](#adding-new-features)
6. [Internationalization (i18n)](#internationalization-i18n)
7. [API Documentation (Swagger)](#api-documentation-swagger)
8. [Database & Caching](#database--caching)
9. [Security](#security)
10. [Testing](#testing)
11. [Deployment](#deployment)
12. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js 20+
- MongoDB 7+
- Redis 7+
- Docker & Docker Compose (optional)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.example .env

# 3. Update .env with your configuration
# Edit MONGODB_URI, JWT_SECRET, REDIS_HOST, etc.

# 4. Start MongoDB and Redis (using Docker)
docker-compose up -d mongodb redis

# 5. Run the application
npm run start:dev
```

### Verify Installation

- Open Swagger UI: http://localhost:3000/api/docs
- Test Health Check: http://localhost:3000/health
- Test API: GET http://localhost:3000/api/v1/users

---

## Project Overview

This is a production-ready NestJS backend built with:

- **Framework**: NestJS 10+ with Fastify adapter
- **Database**: MongoDB with Mongoose ODM
- **Caching**: Redis with cache-manager
- **Authentication**: JWT with Passport
- **API Docs**: Swagger/OpenAPI
- **Logging**: Pino structured logging
- **i18n**: Multi-language support (English, Arabic)
- **Security**: Helmet, Rate Limiting, CORS

### Key Features

✅ Hexagonal Architecture (Ports & Adapters)  
✅ Complete CRUD example (Users module)  
✅ Multi-language support with i18n  
✅ Auto-generated Swagger documentation  
✅ Health check endpoints for Kubernetes  
✅ Redis caching layer  
✅ Global error handling  
✅ Request/Response logging  
✅ Security headers and rate limiting  
✅ Docker support  
✅ TypeScript with strict mode  

---

## Architecture

### Hexagonal Architecture (Ports & Adapters)

The project follows a three-layer architecture:

```
src/
└── modules/
    └── users/
        ├── users.module.ts
        ├── core/
        │   ├── domain/              # Business entities
        │   │   └── entities/
        │   │       └── user.entity.ts
        │   └── application/         # Use cases & DTOs
        │       └── dto/
        │           ├── create-user.dto.ts
        │           ├── update-user.dto.ts
        │           └── user-response.dto.ts
        └── infrastructure/          # External concerns
            ├── controllers/
            │   └── users.controller.ts
            └── mongoose/
                ├── user.schema.ts
                └── users.repository.ts
```

### Layer Responsibilities

1. **Domain Layer** (`core/domain/`)
   - Pure business logic
   - No framework dependencies
   - Business entities and rules

2. **Application Layer** (`core/application/`)
   - Use cases and DTOs
   - Input/output validation
   - Orchestrates domain logic

3. **Infrastructure Layer** (`infrastructure/`)
   - Controllers (HTTP/GraphQL)
   - Database repositories
   - External API integrations

**Dependency Rule**: Dependencies flow inward (Infrastructure → Application → Domain)

---

## Project Structure

```
.
├── src/
│   ├── main.ts                      # Application entry point
│   ├── app.module.ts                # Root module
│   │
│   ├── config/                      # Configuration
│   │   ├── configuration.ts         # Environment loader
│   │   └── validation.ts            # Config validation
│   │
│   ├── core/                        # Core infrastructure
│   │   ├── common/
│   │   │   ├── exceptions.filter.ts # Global error handler
│   │   │   ├── pagination.ts        # Pagination utilities
│   │   │   └── response.interceptor.ts
│   │   └── http/
│   │       ├── helmet.plugin.ts     # Security headers
│   │       ├── rate-limit.plugin.ts # Rate limiting
│   │       └── pino.logger.ts       # Structured logging
│   │
│   ├── modules/                     # Feature modules
│   │   └── users/                   # Example module
│   │
│   ├── shared/                      # Shared modules
│   │   ├── cache/                   # Redis caching
│   │   └── health/                  # Health checks
│   │
│   └── i18n/                        # Translations
│       ├── en/                      # English
│       └── ar/                      # Arabic
│
├── docs/                            # Documentation
│   ├── API_REFERENCE.md
│   ├── ARCHITECTURE.md
│   └── DEPLOYMENT.md
│
├── .env.example                     # Environment template
├── docker-compose.yml               # Docker services
├── Dockerfile                       # Production image
└── package.json
```

---

## Adding New Features

### Step 1: Create Module Structure

```bash
mkdir -p src/modules/products/core/{domain/entities,application/dto}
mkdir -p src/modules/products/infrastructure/{controllers,mongoose}
```

### Step 2: Create Domain Entity

```typescript
// src/modules/products/core/domain/entities/product.entity.ts
export class ProductEntity {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly price: number,
    public readonly stock: number,
  ) {}

  isInStock(): boolean {
    return this.stock > 0;
  }

  canPurchase(quantity: number): boolean {
    return this.stock >= quantity;
  }
}
```

### Step 3: Create DTOs

```typescript
// src/modules/products/core/application/dto/create-product.dto.ts
import { IsString, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Laptop' })
  @IsString()
  name: string;

  @ApiProperty({ example: 999.99 })
  @IsNumber()
  @Min(0)
  price: number;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(0)
  stock: number;
}
```

### Step 4: Create Mongoose Schema

```typescript
// src/modules/products/infrastructure/mongoose/product.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Product extends Document {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  price: number;

  @Prop({ required: true, default: 0 })
  stock: number;
}

export const ProductSchema = SchemaFactory.createForClass(Product);
ProductSchema.index({ name: 1 });
```

### Step 5: Create Repository

```typescript
// src/modules/products/infrastructure/mongoose/products.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product } from './product.schema';
import { ProductEntity } from '../../core/domain/entities/product.entity';

@Injectable()
export class ProductsRepository {
  constructor(
    @InjectModel(Product.name)
    private productModel: Model<Product>,
  ) {}

  async create(data: any): Promise<ProductEntity> {
    const product = new this.productModel(data);
    await product.save();
    return this.toEntity(product);
  }

  async findAll(skip: number, limit: number): Promise<ProductEntity[]> {
    const products = await this.productModel
      .find()
      .skip(skip)
      .limit(limit)
      .exec();
    
    return products.map(p => this.toEntity(p));
  }

  private toEntity(product: any): ProductEntity {
    return new ProductEntity(
      product._id.toString(),
      product.name,
      product.price,
      product.stock,
    );
  }
}
```

### Step 6: Create Controller

```typescript
// src/modules/products/infrastructure/controllers/products.controller.ts
import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { I18n, I18nContext } from 'nestjs-i18n';
import { ProductsRepository } from '../mongoose/products.repository';
import { CreateProductDto } from '../../core/application/dto/create-product.dto';

@ApiTags('Products')
@Controller({ path: 'products', version: '1' })
export class ProductsController {
  constructor(private readonly repository: ProductsRepository) {}

  @Post()
  @ApiOperation({ summary: 'Create a new product' })
  async create(
    @Body() createProductDto: CreateProductDto,
    @I18n() i18n: I18nContext,
  ) {
    const product = await this.repository.create(createProductDto);
    return {
      message: await i18n.t('products.created'),
      data: product,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get all products' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    const skip = (page - 1) * limit;
    const products = await this.repository.findAll(skip, limit);
    return { data: products };
  }
}
```

### Step 7: Create Module

```typescript
// src/modules/products/products.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from './infrastructure/mongoose/product.schema';
import { ProductsRepository } from './infrastructure/mongoose/products.repository';
import { ProductsController } from './infrastructure/controllers/products.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Product.name, schema: ProductSchema },
    ]),
  ],
  controllers: [ProductsController],
  providers: [ProductsRepository],
  exports: [ProductsRepository],
})
export class ProductsModule {}
```

### Step 8: Register Module

```typescript
// src/app.module.ts
import { ProductsModule } from './modules/products/products.module';

@Module({
  imports: [
    // ... other modules
    ProductsModule,
  ],
})
export class AppModule {}
```

### Step 9: Add Translations

```json
// src/i18n/en/products.json
{
  "created": "Product created successfully",
  "updated": "Product updated successfully",
  "deleted": "Product deleted successfully",
  "notFound": "Product not found"
}
```

```json
// src/i18n/ar/products.json
{
  "created": "تم إنشاء المنتج بنجاح",
  "updated": "تم تحديث المنتج بنجاح",
  "deleted": "تم حذف المنتج بنجاح",
  "notFound": "المنتج غير موجود"
}
```

---

## Internationalization (i18n)

### Supported Languages

- `en`: English (default)
- `ar`: Arabic

### Using i18n in Controllers

```typescript
import { I18n, I18nContext } from 'nestjs-i18n';

@Controller()
export class MyController {
  @Post()
  async create(@I18n() i18n: I18nContext) {
    const message = await i18n.t('users.created');
    return { message };
  }
}
```

### Language Detection

The application detects language from multiple sources (in order):

1. Query parameter: `?lng=ar`
2. Request header: `lng: ar`
3. Cookie: `lng=ar`
4. Accept-Language header: `Accept-Language: ar`

### Example Requests

```bash
# English (default)
curl http://localhost:3000/api/v1/users

# Arabic via query
curl http://localhost:3000/api/v1/users?lng=ar

# Arabic via header
curl -H "lng: ar" http://localhost:3000/api/v1/users
```

### Translation Files

Organize translations by feature:

```
i18n/
├── en/
│   ├── general.json    # Common messages
│   ├── errors.json     # Error messages
│   ├── users.json      # Users module
│   └── products.json   # Products module
└── ar/
    └── ... (same structure)
```

---

## API Documentation (Swagger)

### Accessing Swagger UI

- URL: http://localhost:3000/api/docs
- Available only in non-production environments

### Adding Documentation to Endpoints

```typescript
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  @Post()
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 400, description: 'Validation failed' })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async create(@Body() createUserDto: CreateUserDto) {
    // ...
  }
}
```

### DTO Documentation

DTOs are automatically documented thanks to the Swagger plugin:

```typescript
export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'John Doe', minLength: 2 })
  @IsString()
  @MinLength(2)
  name: string;
}
```

---

## Database & Caching

### MongoDB

**Connection configuration** in `src/config/configuration.ts`:

```typescript
mongo: {
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/app',
}
```

**Creating indexes**:

```typescript
@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ required: true, unique: true })
  email: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ email: 1 }); // Single field index
UserSchema.index({ createdAt: -1 }); // Sort optimization
```

### Redis Caching

**Using cache in services**:

```typescript
import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class UsersService {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async getUser(id: string) {
    const cacheKey = `user:${id}`;
    
    // Try cache first
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    // Fetch from database
    const user = await this.repository.findById(id);
    
    // Store in cache for 1 hour
    await this.cacheManager.set(cacheKey, user, 3600);
    
    return user;
  }

  async updateUser(id: string, data: any) {
    const user = await this.repository.update(id, data);
    
    // Invalidate cache
    await this.cacheManager.del(`user:${id}`);
    
    return user;
  }
}
```

---

## Security

### Security Features

1. **Helmet**: Security headers (CSP, XSS protection, HSTS)
2. **Rate Limiting**: 100 requests per minute per IP
3. **CORS**: Configurable cross-origin requests
4. **JWT Authentication**: Secure token-based auth
5. **Input Validation**: class-validator on all DTOs
6. **Password Hashing**: bcrypt with salt rounds

### Rate Limiting

**Global limit**: 100 requests/minute  
**Auth limit**: 5 requests/minute  

Configured in `src/core/http/rate-limit.plugin.ts`

### CORS Configuration

Update `.env`:

```bash
CORS_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

### Important Security Note

The Helmet plugin has a critical fix for development environments:

```typescript
// src/core/http/helmet.plugin.ts
hsts: nodeEnv === 'production' ? { maxAge: 31536000 } : false
```

This prevents blank Swagger pages when accessing from network devices (192.168.x.x) on HTTP-only servers.

---

## Testing

### Unit Tests

```bash
npm run test
```

### E2E Tests

```bash
npm run test:e2e
```

### Test Coverage

```bash
npm run test:cov
```

### Example Test

```typescript
describe('UsersController', () => {
  let controller: UsersController;
  let repository: UsersRepository;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersRepository,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    repository = module.get<UsersRepository>(UsersRepository);
  });

  it('should create a user', async () => {
    const createDto = { email: 'test@example.com', name: 'Test' };
    const expected = { id: '1', ...createDto };
    
    jest.spyOn(repository, 'create').mockResolvedValue(expected);
    
    const result = await controller.create(createDto);
    expect(result.data).toEqual(expected);
  });
});
```

---

## Deployment

### Using Docker Compose

```bash
docker-compose up -d
```

### Building for Production

```bash
npm run build
npm run start:prod
```

### Environment Variables

Ensure these are set in production:

```bash
NODE_ENV=production
MONGODB_URI=mongodb://...
JWT_SECRET=your-super-secret-key-minimum-32-characters
REDIS_HOST=your-redis-host
```

See `docs/DEPLOYMENT.md` for detailed deployment instructions.

---

## Troubleshooting

### Swagger Page is Blank

**Problem**: Accessing Swagger from network device (192.168.x.x) shows blank page.

**Solution**: The Helmet plugin disables HSTS in non-production environments. Ensure `NODE_ENV` is not set to `production` during development.

### MongoDB Connection Failed

**Check**:
1. MongoDB is running: `docker ps`
2. Connection string is correct in `.env`
3. MongoDB credentials are correct
4. Network allows connection to MongoDB port

### Redis Connection Failed

**Check**:
1. Redis is running: `docker ps`
2. `REDIS_HOST` and `REDIS_PORT` are correct
3. If using password, ensure it's set correctly

### Port Already in Use

**Solution**:
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process
kill -9 <PID>
```

### Cannot Find Module

**Solution**:
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## Additional Resources

- **NestJS Documentation**: https://docs.nestjs.com
- **Fastify Documentation**: https://www.fastify.io
- **Mongoose Documentation**: https://mongoosejs.com
- **API Reference**: See `docs/API_REFERENCE.md`
- **Architecture Guide**: See `docs/ARCHITECTURE.md`
- **Deployment Guide**: See `docs/DEPLOYMENT.md`

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the documentation in `docs/`
3. Check the example Users module implementation

Happy coding! 🚀
