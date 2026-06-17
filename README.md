# 🏗️ Multi-Tenant SaaS Backend Platform

A production-quality Proof of Concept demonstrating enterprise-grade NestJS architecture for a multi-tenant AI-powered business operating system.

---

## 📐 Architecture Diagram

```mermaid
graph TB
    subgraph Clients["Clients"]
        WEB[Web App]
        AI[AI Engine]
        MOB[Mobile App]
    end

    subgraph API["NestJS API — api/v1"]
        AUTH[Auth Module<br/>JWT • bcrypt • Guards]
        CO[Company Module<br/>Tenant Isolation • RBAC]
        INT[Integrations Module<br/>Strategy Pattern • Registry]
        INTERNAL[Internal Module<br/>AI Contract Layer]
        AUDIT[Audit Module<br/>Event Sourcing]
        JOBS[Jobs Module<br/>BullMQ Workers]
    end

    subgraph Providers["Integration Providers"]
        STRIPE[StripeProvider]
        PLAID[PlaidProvider 🔜]
        MERGE[MergeProvider 🔜]
        CODAT[CodatProvider 🔜]
    end

    subgraph Infra["Infrastructure"]
        PG[(PostgreSQL<br/>Prisma ORM)]
        REDIS[(Redis<br/>Queue Store)]
        BULL[BullMQ<br/>Workers]
    end

    WEB -->|Bearer JWT| AUTH
    WEB -->|Bearer JWT| CO
    WEB -->|Bearer JWT| INT
    AI  -->|Bearer JWT| INTERNAL
    MOB -->|Bearer JWT| AUTH

    INTERNAL --> INT
    INT --> STRIPE
    INT --> PLAID
    INT --> MERGE
    INT --> CODAT

    AUTH --> PG
    CO   --> PG
    INT  --> PG
    AUDIT --> PG

    JOBS --> REDIS
    JOBS --> BULL
    BULL --> STRIPE
```

---

## 🗄️ Database ER Diagram

```mermaid
erDiagram
    Organization ||--o{ Company : "has many"
    Company ||--o{ Membership : "has many"
    User ||--o{ Membership : "has many"
    Membership ||--o{ Permission : "has many"
    Company ||--o{ IntegrationConnection : "has many"
    User ||--o{ AuditLog : "generates"
    Company ||--o{ AuditLog : "scoped to"

    Organization {
        string id PK
        string name
        string slug UK
        string plan
        datetime createdAt
    }

    User {
        string id PK
        string email UK
        string passwordHash
        string firstName
        string lastName
        boolean isActive
        string refreshToken
        datetime createdAt
    }

    Company {
        string id PK
        string name
        string slug
        string organizationId FK
        datetime createdAt
    }

    Membership {
        string id PK
        string userId FK
        string companyId FK
        enum role "OWNER|ADMIN|MEMBER"
        boolean isActive
    }

    Permission {
        string id PK
        string membershipId FK
        string permission
    }

    IntegrationConnection {
        string id PK
        string companyId FK
        string providerName
        string accountId
        string accessTokenEnc
        enum status "ACTIVE|INACTIVE|ERROR|PENDING"
        json metadata
        datetime lastSyncAt
    }

    AuditLog {
        string id PK
        string userId FK
        string companyId FK
        enum action
        json metadata
        string ipAddress
        datetime createdAt
    }
```

---

## 📁 Project Structure

```
saas-platform/
├── docker/
│   └── Dockerfile              # Multi-stage: dev → build → production
├── prisma/
│   ├── schema.prisma           # Complete data model
│   └── seed.ts                 # Demo data (3 users, 2 companies, integrations)
├── src/
│   ├── main.ts                 # Bootstrap, Swagger, CORS, global pipes
│   ├── app.module.ts           # Root module: config, throttle, BullMQ, all modules
│   │
│   ├── common/
│   │   ├── prisma/
│   │   │   ├── prisma.service.ts   # PrismaClient + lifecycle hooks
│   │   │   └── prisma.module.ts    # Global module (no need to import per-module)
│   │   ├── decorators/
│   │   │   └── permissions.decorator.ts  # @RequirePermissions(...)
│   │   └── guards/
│   │       └── permissions.guard.ts      # RBAC enforcement + tenant isolation
│   │
│   ├── auth/
│   │   ├── dto/auth.dto.ts          # RegisterDto, LoginDto, RefreshTokenDto
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts      # Passport JWT strategy
│   │   ├── guards/
│   │   │   └── jwt-auth.guard.ts    # Respects @Public() decorator
│   │   ├── decorators/
│   │   │   ├── public.decorator.ts      # @Public() — skip auth
│   │   │   └── current-user.decorator.ts # @CurrentUser() param decorator
│   │   ├── auth.service.ts          # register, login, refresh, me
│   │   ├── auth.controller.ts       # POST /auth/* GET /auth/me
│   │   └── auth.module.ts
│   │
│   ├── company/
│   │   ├── dto/company.dto.ts       # CreateCompanyDto, UpdateCompanyDto
│   │   ├── company.service.ts       # CRUD with tenant isolation
│   │   ├── company.controller.ts    # GET/POST/PUT /companies
│   │   └── company.module.ts
│   │
│   ├── integrations/
│   │   ├── integration-provider.interface.ts  # IntegrationProvider contract
│   │   ├── integration.registry.ts            # Strategy registry (DI-based)
│   │   ├── integrations.service.ts            # Delegates to registry
│   │   ├── integrations.controller.ts         # /companies/:id/integrations/:provider/*
│   │   ├── integrations.module.ts
│   │   ├── dto/integration.dto.ts
│   │   └── stripe/
│   │       └── stripe.provider.ts             # Full StripeProvider implementation
│   │
│   ├── internal/                              # AI layer contract
│   │   ├── internal.service.ts     # summary, metrics, connections, actions
│   │   ├── internal.controller.ts  # GET /internal/company/:id/*
│   │   └── internal.module.ts
│   │
│   ├── audit/
│   │   ├── audit.service.ts        # log(), findAll() — never throws
│   │   ├── audit.controller.ts     # GET /audit/me, /audit/company/:id
│   │   └── audit.module.ts
│   │
│   └── jobs/
│       ├── queues/
│       │   └── queue.constants.ts  # Queue name constants
│       ├── processors/
│       │   ├── sync-company.processor.ts     # Syncs all active integrations
│       │   ├── sync-stripe.processor.ts      # Stripe-specific sync
│       │   └── refresh-tokens.processor.ts   # OAuth token refresh
│       ├── jobs.service.ts         # enqueue* methods + stats
│       ├── jobs.controller.ts      # POST /jobs/sync-*, GET /jobs/stats
│       └── jobs.module.ts
│
├── docker-compose.yml          # App + Postgres + Redis + Adminer + Redis GUI
├── .env.example                # All environment variables documented
├── package.json
├── tsconfig.json
└── nest-cli.json
```

---

## 🚀 Quick Start

### Option A — Docker Compose (recommended)

```bash
# 1. Clone & configure
cp .env.example .env
# Edit .env — at minimum set your JWT secrets

# 2. Start everything
docker compose up -d

# 3. Run migrations + seed
docker compose exec app npx prisma migrate dev
docker compose exec app npm run db:seed

# 4. Open Swagger
open http://localhost:3000/api/docs
```

### Option B — Local Development

```bash
# Prerequisites: Node 20+, PostgreSQL 16, Redis 7

# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Set DATABASE_URL and REDIS_HOST

# 3. Generate Prisma client + migrate
npx prisma generate
npx prisma migrate dev

# 4. Seed demo data
npm run db:seed

# 5. Start dev server
npm run start:dev
```

### Available Services (Docker)

| Service         | URL                          | Credentials         |
|-----------------|------------------------------|---------------------|
| API             | http://localhost:3000/api    | —                   |
| Swagger UI      | http://localhost:3000/api/docs | —                 |
| Adminer (DB UI) | http://localhost:8080        | postgres / postgres |
| Redis Commander | http://localhost:8081        | —                   |

---

## 🔐 Authentication Flow

```
POST /api/v1/auth/register  →  { user, accessToken, refreshToken }
POST /api/v1/auth/login     →  { user, accessToken, refreshToken }
POST /api/v1/auth/refresh   →  { accessToken, refreshToken }
GET  /api/v1/auth/me        →  { user + company memberships }
```

All protected routes require: `Authorization: Bearer <accessToken>`

Access tokens expire in **15 minutes**. Use the refresh endpoint to get a new pair.

---

## 👥 RBAC Permission Matrix

| Permission           | OWNER | ADMIN | MEMBER |
|---------------------|-------|-------|--------|
| company.read        | ✅    | ✅    | ✅     |
| company.write       | ✅    | ✅    | ❌     |
| finance.read        | ✅    | ✅    | ✅     |
| finance.write       | ✅    | ❌    | ❌     |
| integrations.manage | ✅    | ❌    | ❌     |

Enforced via `PermissionsGuard` — checks membership + permissions in one DB query.

---

## 🔌 Integration Architecture

The platform uses the **Strategy Pattern** for provider-agnostic integrations:

```typescript
// Any new provider just implements this interface:
interface IntegrationProvider {
  readonly providerName: string;
  connect(companyId, payload): Promise<void>
  disconnect(companyId): Promise<void>
  sync(companyId): Promise<SyncResult>
  getMetrics(companyId): Promise<ProviderMetrics>
  executeAction(companyId, payload): Promise<unknown>
}

// Register it in IntegrationRegistry:
constructor(private stripe: StripeProvider, private plaid: PlaidProvider) {
  this.register(stripe);
  this.register(plaid); // one line to add a new provider
}
```

### Adding a New Provider (e.g. Plaid)

1. Create `src/integrations/plaid/plaid.provider.ts` implementing `IntegrationProvider`
2. Add `PlaidProvider` to `IntegrationsModule` providers
3. Inject it into `IntegrationRegistry` and call `this.register(plaid)`

That's it. Zero changes to controllers, services, or the AI layer.

---

## 🤖 Internal API (AI Layer Contract)

The AI engine **only** communicates through `/internal/*`. It never touches Stripe directly.

```
GET  /api/v1/internal/company/:id/summary      # { revenue, expenses, profit }
GET  /api/v1/internal/company/:id/metrics      # per-provider breakdown
GET  /api/v1/internal/company/:id/connections  # integration statuses
GET  /api/v1/internal/company/:id/health       # overall health check
POST /api/v1/internal/company/:id/actions      # { provider, action, params }
```

**Example action call from AI:**
```json
POST /api/v1/internal/company/clxxx/actions
{
  "provider": "stripe",
  "action": "get_balance",
  "params": {}
}
```

---

## ⚙️ Background Jobs (BullMQ)

| Queue                   | Trigger                  | Retries | Description                        |
|-------------------------|--------------------------|---------|------------------------------------|
| `sync-company-data`     | Manual / scheduled       | 3×exp   | Syncs all active integrations      |
| `sync-stripe-data`      | Manual / post-connect    | 3×exp   | Stripe-specific data pull          |
| `refresh-provider-tokens` | Scheduled (cron)       | 2×      | Refreshes expiring OAuth tokens    |

```bash
# Trigger via API
POST /api/v1/jobs/sync-company/:companyId
POST /api/v1/jobs/sync-stripe/:companyId
POST /api/v1/jobs/refresh-tokens
GET  /api/v1/jobs/stats
```

---

## 📋 Example API Requests

### 1. Register + Login

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","firstName":"Test","lastName":"User","password":"Password123!"}'

# Login (use seeded user)
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@acme.com","password":"Password123!"}'
```

### 2. Company Management

```bash
export TOKEN="<your_access_token>"

# List my companies
curl http://localhost:3000/api/v1/companies \
  -H "Authorization: Bearer $TOKEN"

# Get company details (replace with real ID from seed)
curl http://localhost:3000/api/v1/companies/<companyId> \
  -H "Authorization: Bearer $TOKEN"
```

### 3. Connect Stripe Integration

```bash
curl -X POST http://localhost:3000/api/v1/companies/<companyId>/integrations/stripe/connect \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"accountId":"acct_demo123","accessToken":"sk_test_demo","metadata":{"mode":"test"}}'
```

### 4. Internal API (AI layer)

```bash
# Financial summary
curl http://localhost:3000/api/v1/internal/company/<companyId>/summary \
  -H "Authorization: Bearer $TOKEN"

# Execute action
curl -X POST http://localhost:3000/api/v1/internal/company/<companyId>/actions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"provider":"stripe","action":"get_balance"}'
```

---

## 🌍 Environment Variables

| Variable               | Description                        | Default      |
|------------------------|------------------------------------|--------------|
| `NODE_ENV`             | Environment                        | development  |
| `PORT`                 | HTTP port                          | 3000         |
| `DATABASE_URL`         | PostgreSQL connection string       | —            |
| `REDIS_HOST`           | Redis hostname                     | localhost    |
| `REDIS_PORT`           | Redis port                         | 6379         |
| `JWT_ACCESS_SECRET`    | Access token signing secret        | **CHANGE**   |
| `JWT_REFRESH_SECRET`   | Refresh token signing secret       | **CHANGE**   |
| `JWT_ACCESS_EXPIRES_IN`| Access token TTL                   | 15m          |
| `JWT_REFRESH_EXPIRES_IN`| Refresh token TTL                 | 7d           |
| `ENCRYPTION_KEY`       | 32-char key for token encryption   | **CHANGE**   |
| `STRIPE_SECRET_KEY`    | Stripe API key                     | —            |
| `THROTTLE_TTL`         | Rate limit window (seconds)        | 60           |
| `THROTTLE_LIMIT`       | Max requests per window            | 100          |

---

## 🏭 Production Checklist

- [ ] Replace all placeholder secrets in `.env`
- [ ] Enable `ENCRYPTION_KEY` and encrypt stored access tokens properly
- [ ] Configure PostgreSQL SSL (`?sslmode=require` in DATABASE_URL)
- [ ] Set up Redis AUTH password
- [ ] Restrict CORS origins in `main.ts`
- [ ] Add rate limiting per route (currently global)
- [ ] Set up database connection pooling (PgBouncer / RDS Proxy)
- [ ] Deploy BullMQ workers as separate containers for independent scaling
- [ ] Add distributed tracing (OpenTelemetry)
- [ ] Set up `prisma migrate deploy` in CI/CD pipeline (not `migrate dev`)
- [ ] Configure structured logging with log aggregation (CloudWatch, Datadog)

---

## 🧪 Test Credentials (from seed)

| Email              | Password       | Role   | Company    |
|--------------------|----------------|--------|------------|
| owner@acme.com     | Password123!   | OWNER  | Acme HQ    |
| admin@acme.com     | Password123!   | ADMIN  | Acme HQ    |
| member@acme.com    | Password123!   | MEMBER | Acme HQ    |
