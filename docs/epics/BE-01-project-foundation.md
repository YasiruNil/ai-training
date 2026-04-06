# BE-01 — Project Foundation & Infrastructure Setup

| Field | Detail |
|-------|--------|
| Epic ID | BE-01 |
| Title | Project Foundation & Infrastructure Setup |
| Priority | Critical — must be completed first |
| Depends On | None |
| Blocks | All other backend epics |
| Estimated Effort | Large |

---

## Summary

Establish the complete backend project skeleton using Clean Architecture principles. This epic covers the initial scaffolding of all four architectural layers, infrastructure wiring, environment configuration, containerisation, database initialisation, and CI pipeline setup. Nothing else can be built without this foundation.

---

## Business Value

Every other backend capability depends on this epic being in place. A well-structured foundation means:
- Developers can onboard to the codebase in hours, not days
- Business rules remain testable without spinning up Docker
- Infrastructure can be swapped (e.g. different DB, different message broker) without touching domain logic

---

## Scope

### In Scope

- Node.js 22 + TypeScript 5 project initialisation (strict mode)
- Clean Architecture directory structure: `src/domain/`, `src/application/`, `src/adapters/`, `src/infrastructure/`
- Fastify 5 server bootstrap with `@fastify/jwt`, `@fastify/cors`, `@fastify/rate-limit` plugins
- Prisma 5 schema with all models (see backend architecture § 7.1), initial migration, and seed script
- PostgreSQL 16 connection via Prisma Client singleton
- Redis 7 connection via ioredis singleton
- Zod-validated environment configuration (`src/infrastructure/config/env.ts`)
- Composition root / dependency injection container (`src/infrastructure/container/index.ts`)
- Docker Compose setup: `api`, `postgres`, `redis` services
- Pino structured JSON logging (built into Fastify)
- Vitest setup with sample passing test
- ESLint + Prettier configuration
- GitHub Actions CI: lint → type-check → test pipeline
- Base API response envelope: `{ data, meta, error }` on all routes
- Global error handler mapping domain exceptions to HTTP status codes

### Out of Scope

- Business logic (belongs in feature epics BE-02 onwards)
- Email or SMS integration (BE-10)
- Deployment to cloud infrastructure (separate ops epic)

---

## User Stories

**BE-01-S1:** As a developer, I can run `docker compose up` and have the API, database, and Redis available locally within 2 minutes, so I can start building features immediately.

**BE-01-S2:** As a developer, I can run `npm run test` and all tests execute without requiring Docker or any external service, so the test suite is fast and CI-friendly.

**BE-01-S3:** As a developer, I can see all environment variables validated with descriptive error messages at startup if any are missing, so misconfiguration is caught immediately.

**BE-01-S4:** As a developer, I can import from any layer and TypeScript will enforce that inner layers (domain, application) do not import outer layers (Fastify, Prisma), so the Dependency Rule is enforced at compile time.

**BE-01-S5:** As an operator, any unhandled exception produces a structured JSON log entry with `requestId`, `error.code`, and `stack` (dev only), so incidents are diagnosable from logs alone.

---

## Acceptance Criteria

- [ ] `npm run dev` starts Fastify on port 3001 with Pino logging
- [ ] `GET /health` returns `{ status: "ok", db: "connected", redis: "connected" }`
- [ ] All Prisma models defined per architecture § 7.1 and initial migration applied cleanly
- [ ] Seed script inserts 4 bays (Bay 1–4), 1 admin user, and at least 3 service types idempotently
- [ ] Domain layer (`src/domain/`) has zero imports from any `node_modules` package
- [ ] Application layer (`src/application/`) imports only from `src/domain/`
- [ ] `npm test` runs and passes without external services
- [ ] `docker compose up` brings all three services healthy; API responds to `/health`
- [ ] All env vars validated via Zod at startup; missing vars produce a clear error and halt
- [ ] ESLint passes with zero warnings on `src/`
- [ ] GitHub Actions CI completes in under 3 minutes on a clean push

---

## Technical Notes

- Use `tsconfig.json` path aliases (`@domain/*`, `@application/*`, `@adapters/*`, `@infrastructure/*`) to enforce import boundaries
- Seed script must use `upsert` (not `create`) for idempotency — safe to re-run in any environment
- The composition root wires all dependencies; no `new SomeUseCase()` calls inside route handlers
- BullMQ workers start in the same process as Fastify for simplicity in v1.0; can be extracted to a separate process later
- Rate limiting: 100 requests/minute per IP globally; stricter limits applied per-route in feature epics

---

## Definition of Done

- All acceptance criteria checked
- PR reviewed and merged to `main`
- Docker Compose `up` verified by a second developer on a clean machine
- Architecture Decision Record (ADR) written documenting Clean Architecture layer boundaries
