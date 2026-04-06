# BE-12 — Caching & Performance

| Field | Detail |
|-------|--------|
| Epic ID | BE-12 |
| Title | Caching & Performance |
| Priority | Medium |
| Depends On | BE-01, BE-05, BE-06, BE-07, BE-11 |
| Blocks | None |
| Estimated Effort | Medium |

---

## Summary

Implement the Redis caching strategy, rate limiting configuration, and performance safeguards that ensure the API remains responsive under real-world load. The caching layer sits between use cases and the database for read-heavy, frequently accessed data. Cache invalidation is explicit and triggered by the relevant use cases, not by TTL alone.

---

## Business Value

- Slot availability is queried by every customer during the booking wizard — caching the result for 60s reduces database load by 90%+ during peak hours
- Bay board is auto-refreshed every 30 seconds on the admin dashboard — without caching this becomes a high-frequency expensive join query
- Uncached service type lists are fetched on every page load of the booking wizard — 10-minute cache eliminates redundant queries
- Rate limiting protects the station's production infrastructure from abuse and ensures fair resource access

---

## Scope

### In Scope

**ICacheService Port & Adapter**
- `ICacheService` port: `get<T>(key): Promise<T | null>`, `set<T>(key, value, ttlSeconds): Promise<void>`, `del(key): Promise<void>`, `delByPattern(pattern): Promise<void>`
- `IoredisCacheAdapter` implementing `ICacheService` using ioredis
- Adapter injected into all use cases that need caching — the application layer never imports ioredis directly

**Cache Keys & TTLs**

| Cache Key | TTL | Invalidated By |
|-----------|-----|----------------|
| `availability:{date}` | 60s | `CreateBookingUseCase`, `CancelBookingUseCase`, `RescheduleBookingUseCase`, `SetBayStatusUseCase` |
| `serviceTypes:active` | 600s (10 min) | `CreateServiceTypeUseCase`, `UpdateServiceTypeUseCase`, `ToggleServiceTypeUseCase` |
| `bays:all` | 30s | `SetBayStatusUseCase`, `AssignBayUseCase` |
| `dashboard:summary:{date}` | 30s | Any booking or progress state change |
| `staff:free:{date}:{slotStart}:{slotEnd}` | 60s | `AssignStaffUseCase`, `SetStaffAvailabilityUseCase`, `LogStaffLeaveUseCase` |
| `refresh:{token}` | 7 days | `LogoutUseCase`, `RefreshTokenUseCase` |

**Rate Limiting (Fastify `@fastify/rate-limit`)**

| Route Group | Limit | Window |
|-------------|-------|--------|
| Global | 100 req | 1 minute per IP |
| `POST /auth/login` | 10 req | 1 minute per IP |
| `POST /auth/register` | 5 req | 1 minute per IP |
| `POST /auth/password-reset/request` | 3 req | 1 minute per IP |
| `GET /bookings/availability` | 30 req | 1 minute per IP |
| `GET /bookings/:id/progress/stream` | 5 connections | per user (JWT sub) |

**Performance Safeguards**
- Prisma query timeout: 10s global; 5s for SSE-related queries
- Redis connection pool: max 10 connections for regular operations; 1 additional pool for BullMQ; separate dedicated connections for SSE subscribers (max 50 concurrent — see BE-09)
- Slow query logging: any Prisma query exceeding 500ms is logged at `warn` level with the query string (sanitised — no user data)
- Health endpoint (`GET /health`) checks Prisma connectivity, Redis ping, and BullMQ worker status

### Out of Scope

- CDN-level caching (infrastructure concern, not application concern)
- Database query result caching via Prisma extensions (ioredis adapter is the chosen approach)
- Cache warming on startup (TTL-based lazy population is sufficient for v1.0)
- Distributed rate limiting across multiple API instances (single-instance in v1.0; Redis-backed rate limit is already cluster-ready for future scaling)

---

## User Stories

**BE-12-S1:** As a customer, the slot availability response is returned in under 200ms during normal load so the booking wizard feels instant.

**BE-12-S2:** As an admin, the bay board refreshes every 30 seconds without putting significant database load on the system so other operations are not affected.

**BE-12-S3:** As a developer, I inject `ICacheService` into use cases and never import ioredis directly so I can unit test use cases without a Redis connection.

**BE-12-S4:** As an operator, aggressive clients or bots hitting the login endpoint are rate-limited after 10 attempts per minute so brute-force attacks are mitigated.

**BE-12-S5:** As an operator, the health endpoint always reflects the true state of all backend services so I can use it for load balancer health checks and uptime monitoring.

**BE-12-S6:** As a developer, cache invalidation happens automatically inside the relevant use case so stale data is never served after a mutation, regardless of TTL.

**BE-12-S7:** As an operator, slow database queries are logged with timing information so I can identify and optimise bottlenecks proactively.

---

## Acceptance Criteria

- [ ] `ICacheService` port exists in `src/application/ports/cache.service.port.ts` with `get`, `set`, `del`, `delByPattern` methods
- [ ] `IoredisCacheAdapter` fully implements `ICacheService`; unit tests mock ioredis without a real Redis connection
- [ ] `GET /bookings/availability` — second identical request within 60s is served from cache (Redis `GET` returns hit); DB is not queried on cache hit
- [ ] Creating a booking invalidates `availability:{date}` within 100ms of `CreateBookingUseCase` completion
- [ ] `GET /bays` served from `bays:all` cache; bay status update invalidates cache and the next `GET /bays` returns fresh data
- [ ] `GET /services` (active service types) served from `serviceTypes:active` cache (600s); create/update/toggle invalidates it
- [ ] `POST /auth/login` returns `429 Too Many Requests` after 10 attempts within 1 minute from the same IP, with `Retry-After` header
- [ ] `GET /health` returns `{ status: "ok", db: "connected", redis: "connected", workers: "running" }` when all services healthy; returns `503` with failure detail if any service is down
- [ ] Prisma queries exceeding 500ms produce a `warn` log entry with query duration but no user PII in the message
- [ ] Unit tests for all use cases that use caching pass without a running Redis instance (mock `ICacheService`)
- [ ] `GET /bookings/availability` p99 response time < 200ms under 50 concurrent requests (load test)

---

## Technical Notes

- `delByPattern(pattern)` for availability invalidation: `redis.keys(`availability:*`)` then `redis.del(...keys)` — acceptable for v1.0 with low key count; consider Lua script for atomicity in v2.0
- Rate limit state stored in Redis (ioredis) — the `@fastify/rate-limit` plugin accepts a custom `store` backed by ioredis, making it cluster-safe
- Slow query logging via Prisma middleware:
  ```typescript
  prisma.$use(async (params, next) => {
    const start = Date.now()
    const result = await next(params)
    const duration = Date.now() - start
    if (duration > 500) logger.warn({ duration, model: params.model, action: params.action }, 'Slow query')
    return result
  })
  ```
- The SSE subscriber pool is separate from the main ioredis pool; each SSE connection creates and destroys its own subscriber instance — resource tracked in `GET /health`

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: all use cases that interact with `ICacheService` tested with mock — no Redis needed
- Integration test: cache hit verification — `GET /availability` → assert Redis `GET` called → assert DB not queried on second request
- Integration test: cache invalidation — create booking → `GET /availability` → assert fresh (no stale slot shown as available)
- Load test: 50 concurrent availability requests — p99 < 200ms, Redis hit rate > 95%
- Rate limit test: 11 login attempts from same IP within 60s → 11th returns `429`
