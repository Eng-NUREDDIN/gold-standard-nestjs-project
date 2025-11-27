# 🏗️ Gold Standard NestJS

> **Production-Ready NestJS Architecture**: Hexagonal + Modular Monolith + Fastify + MongoDB

[![NestJS](https://img.shields.io/badge/NestJS-10+-E0234E?logo=nestjs)](https://nestjs.com/)
[![Fastify](https://img.shields.io/badge/Fastify-4+-000000?logo=fastify)](https://www.fastify.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7+-47A248?logo=mongodb)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-7+-DC382D?logo=redis)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker)](https://www.docker.com/)

---

## 📋 Table of Contents

- [Overview](#overview)
- [Why This Architecture?](#why-this-architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Documentation](#documentation)
- [Technology Stack](#technology-stack)
- [Features](#features)
- [Development](#development)
- [Deployment](#deployment)
- [Contributing](#contributing)

---

## 🎯 Overview

This project represents a **"Gold Standard" NestJS architecture** combining:

- **Hexagonal Architecture (Ports & Adapters)**: Pure business logic independent of frameworks
- **Modular Monolith**: Strong module boundaries with easy microservice extraction
- **Performance First**: Fastify (2-3x faster than Express)
- **Security First**: Helmet + Rate Limiting + validation pipelines
- **Auto-Generated Docs**: Swagger with NestJS CLI plugin
- **Production Ready**: Docker + CI/CD + Health Checks + Monitoring

Perfect for **SaaS products**, **enterprise systems**, and **high-traffic APIs**.

---

## 💎 Why This Architecture?

### vs. Standard MVC NestJS

| Feature | Standard MVC | **Gold Standard** |
|---------|-------------|-------------------|
| Architecture | Layered | **Hexagonal + Modular Monolith** |
| Business Logic | Mixed with infrastructure | **Pure domain layer** |
| Testability | Integration tests required | **True unit tests** |
| HTTP Adapter | Express (slower) | **Fastify (2-3x faster)** |
| API Docs | Manual decoration | **Auto-generated** |
| Security | Basic JWT | **OIDC + JWKS + RBAC** |
| Caching | Manual | **Built-in Redis** |
| Background Jobs | External service | **Integrated BullMQ** |

### Key Benefits

- ✅ **Framework Independent**
- ✅ **Easy Testing**
- ✅ **Future-Proof**
- ✅ **Performance**
- ✅ **Security**
- ✅ **Developer Experience**

---

## 🚀 Quick Start

### Prerequisites

- Node.js ≥ 20.0.0
- npm ≥ 10.0.0
- Docker (optional)

### Installation

\`\`\`bash
# 1. Clone repository
git clone <repository-url>
cd gold-standard-nestjs

# 2. Install dependencies
npm install

# 3. Copy environment variables
cp .env.example .env

# 4. Start infrastructure (MongoDB + Redis)
docker-compose up -d mongodb redis

# 5. Run development server
npm run start:dev
\`\`\`

### Access Points

- **API**: http://localhost:3000
- **Swagger UI**: http://localhost:3000/api/docs
- **Health Check**: http://localhost:3000/health
- **Metrics**: http://localhost:3000/metrics
- **Bull Dashboard**: http://localhost:3000/admin/queues

---

## 📁 Project Structure

\`\`\`
gold-standard-nestjs/
├── src/
│   ├── main.ts                 # Entry point + Swagger setup
│   ├── app.module.ts           # Root module
│   │
│   ├── config/                 # Environment configuration
│   │   ├── configuration.ts
│   │   └── validation.ts
│   │
│   ├── shared/                 # Shared kernel (DRY)
│   │   ├── base/              # BaseController, BaseService
│   │   ├── decorators/        # @CurrentUser, @Roles
│   │   ├── guards/            # JwtAuthGuard, RolesGuard
│   │   └── interceptors/      # LoggingInterceptor
│   │
│   ├── core/                   # Core infrastructure
│   │   ├── database/          # MongoDB connection
│   │   ├── cache/             # Redis cache service
│   │   ├── queue/             # BullMQ setup
│   │   └── auth/              # OIDC/JWT configuration
│   │
│   └── modules/                # Feature modules
│       ├── users/
│       │   ├── domain/        # User entity (pure TS)
│       │   ├── application/   # Use cases + ports
│       │   ├── infrastructure/# Mongoose repository
│       │   └── presentation/  # Controllers + DTOs
│       └── products/
│           └── (same structure)
│
├── docs/                       # Documentation
│   └── DEPLOYMENT.md          # Deployment guide
│
├── test/                       # E2E tests
├── Dockerfile                  # Production build
├── docker-compose.yml          # Local development
└── package.json
\`\`\`

### Hexagonal Architecture Layers

Each module follows a strict 4-layer structure:

1. **Domain** (`domain/`): Pure business logic, no framework dependencies
2. **Application** (`application/`): Use cases and ports (interfaces)
3. **Infrastructure** (`infrastructure/`): Adapters (Mongoose, HTTP clients)
4. **Presentation** (`presentation/`): HTTP controllers, DTOs, Swagger

**Dependency Rule**: Dependencies point **INWARD** (toward domain).

---

## 📚 Documentation

Current repo intentionally ships with a lean README. Add internal documentation to suit your team’s needs.

---

## 🛠️ Technology Stack

### Core

- **NestJS 10+**: Enterprise-grade Node.js framework
- **Fastify**: High-performance HTTP server (2-3x faster than Express)
- **TypeScript 5+**: Type-safe development
- **Mongoose**: MongoDB ODM with TypeScript schemas

### Infrastructure

- **MongoDB 7**: Flexible document database
- **Redis 7**: In-memory cache and session store
- **BullMQ**: Background job processing with retry logic
- **Pino**: Fast structured logging

### Security

- **OIDC (OpenID Connect)**: Enterprise authentication
- **Passport-JWT + JWKS**: Token validation with key rotation
- **Helmet**: Secure HTTP headers
- **Rate Limiting**: DDoS protection

### DevOps

- **Docker**: Multi-stage production builds
- **Gitlab Actions**: CI/CD workflows
- **Swagger/OpenAPI**: Auto-generated API documentation
- **Prometheus**: Metrics and monitoring

---

## ✨ Features

### Performance

- ⚡ **Fastify Adapter**: 50,000+ req/sec (vs Express: 30,000)
- 💾 **Redis Cache-Aside**: Sub-millisecond reads
- 📋 **BullMQ**: Async job processing with priorities
- 🔄 **Connection Pooling**: Optimized database connections

### Security

- 🔐 **OIDC Authentication**: Enterprise SSO integration
- 👥 **RBAC**: Role-based access control (`@Roles('admin')`)
- 🛡️ **Helmet**: XSS, CSP, HSTS protection
- 🚦 **Rate Limiting**: Per-IP and per-route limits
- 🔒 **Input Validation**: class-validator + Joi schemas

### Developer Experience

- 📝 **Auto-Generated Swagger**: NestJS CLI plugin
- 🎯 **Path Aliases**: `@shared`, `@modules`, `@core`
- 🧪 **Easy Testing**: Mock ports, pure unit tests
- 🔥 **Hot Reload**: Fast development cycle
- 📊 **Bull Dashboard**: Visual job queue monitoring

### Production Ready

- 🐳 **Docker**: Multi-stage builds (150MB images)
- ☁️ **CI/CD**: Gitlab Actions workflows
- 💚 **Health Checks**: `/health`, `/ready`, `/startup`
- 📈 **Metrics**: Prometheus `/metrics` endpoint
- 📋 **Structured Logging**: Pino with correlation IDs

---

## 👨‍💻 Development

### Available Scripts

\`\`\`bash
# Development
npm run start:dev       # Start with hot reload
npm run start:debug     # Start with debugger

# Build
npm run build           # Compile TypeScript

# Testing
npm test                # Unit tests
npm run test:watch      # Watch mode
npm run test:cov        # Coverage report
npm run test:e2e        # End-to-end tests

# Code Quality
npm run lint            # ESLint
npm run lint:fix        # Auto-fix issues
npm run format          # Prettier
\`\`\`

### Creating a New Module

\`\`\`bash
# 1. Create directory structure
mkdir -p src/modules/products/{domain,application/{ports,use-cases},infrastructure/{repositories/mongoose,schemas},presentation/{controllers,dto,responses}}

# 2. Create files following hexagonal pattern
# See existing modules/users/ as reference

# 3. Register module in app.module.ts
import { ProductsModule } from './modules/products/products.module';
\`\`\`

### Coding Standards

- **Domain Layer**: NO framework imports (pure TypeScript)
- **Application Layer**: Define ports (interfaces), implement use cases
- **Infrastructure Layer**: Implement ports with real adapters
- **Presentation Layer**: Controllers, DTOs, Swagger decorators

**Import Direction**: `Presentation → Application → Domain ← Infrastructure`

---

## 🚀 Deployment

### Docker

\`\`\`bash
# Build production image
docker build -t gold-standard-api:latest .

# Run container
docker run -d -p xxxx:xxxx \\
  -e NODE_ENV=production \\
  -e MONGODB_URI=mongodb://... \\
  -e REDIS_HOST=redis \\
  gold-standard-api:latest
\`\`\`

### Docker Compose (Production)

\`\`\`bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Scale application
docker-compose up -d --scale app=3
\`\`\`

### Environment Variables

See `.env.example` for all required variables. Key variables:

- `NODE_ENV`: `development` | `staging` | `production`
- `MONGODB_URI`: MongoDB connection string
- `REDIS_HOST`, `REDIS_PORT`: Redis connection
- `JWT_SECRET`: Minimum 32 characters
- `OIDC_ISSUER`, `OIDC_JWKS_URI`: OIDC provider URLs

---

## 📖 Learn More

### Architecture

- **Hexagonal Architecture**: [Alistair Cockburn's article](https://alistair.cockburn.us/hexagonal-architecture/)
- **Domain-Driven Design**: Eric Evans' DDD book
- **Modular Monolith**: Simon Brown's C4 model

### Technologies

- [NestJS Documentation](https://docs.nestjs.com)
- [Fastify Documentation](https://www.fastify.io/docs)
- [Mongoose Documentation](https://mongoosejs.com/docs)
- [BullMQ Documentation](https://docs.bullmq.io)

---

## 🤝 Contributing

Contributions welcome! Please follow:

1. Create a feature branch
2. Follow existing code style
3. Add tests for new features
4. Update documentation
5. Submit a pull request

---

## 📄 License

MIT License - see [LICENSE](./LICENSE) file for details.

---

## 🙏 Acknowledgments

This architecture is inspired by:

- **Hexagonal Architecture** (Alistair Cockburn)
- **Clean Architecture** (Robert C. Martin)
- **Domain-Driven Design** (Eric Evans)
- **NestJS Best Practices** (official documentation)

---

## 📞 Support

Please open issues or discussions in your team’s tracker.

---
