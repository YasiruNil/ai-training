# BE-02 — Authentication & Authorisation

| Field | Detail |
|-------|--------|
| Epic ID | BE-02 |
| Title | Authentication & Authorisation |
| Priority | Critical |
| Depends On | BE-01 |
| Blocks | BE-03, BE-04, BE-05, BE-06, BE-07, BE-08, BE-09, BE-10, BE-11 |
| Estimated Effort | Large |

---

## Summary

Implement the full authentication and authorisation system including customer self-registration, staff/admin account creation, JWT-based login, silent token refresh, logout with token revocation, password reset via email, and role-based access control (RBAC) enforced on every protected endpoint.

---

## Business Value

Authentication is the gateway to the entire platform. Without it:
- Customers cannot self-register or book services
- Staff cannot access their jobs
- Admin has no secure operational control

Solid auth also protects sensitive customer and vehicle data from unauthorised access — a legal and trust requirement for the business.

---

## Scope

### In Scope

**Registration & Login**
- `POST /api/v1/auth/register` — customer self-registration (email, phone, password, full name)
- `POST /api/v1/auth/login` — returns access token (30 min JWT) + refresh token (7-day opaque, stored in Redis)
- `POST /api/v1/auth/refresh` — exchange valid refresh token for new access token
- `POST /api/v1/auth/logout` — revokes refresh token from Redis

**Password Reset**
- `POST /api/v1/auth/password-reset/request` — generate reset token, enqueue email
- `POST /api/v1/auth/password-reset/confirm` — validate token, update password hash

**Admin Account Management**
- Admin can create staff/manager accounts (email invite flow or direct credential creation)
- Admin can deactivate any user account (`isActive = false`)

**RBAC Middleware**
- Fastify `onRequest` hook verifies JWT on all non-public routes
- Role guard decorator/plugin rejects requests where `request.user.role` is not in the allowed set
- Public routes (`/auth/register`, `/auth/login`, `/auth/password-reset/*`, `/health`) bypass JWT verification

**Domain & Application Layer**
- `User` entity with `role`, `isActive`, `passwordHash`
- `RegisterUseCase`, `LoginUseCase`, `RefreshTokenUseCase`, `LogoutUseCase`
- `RequestPasswordResetUseCase`, `ConfirmPasswordResetUseCase`
- `IPasswordHasher` port implemented by `BcryptHasherAdapter`
- `ITokenService` port implemented by `FastifyJwtAdapter`

### Out of Scope

- OAuth / social login (future version)
- Multi-factor authentication (future version)
- Session-based auth (stateless JWT chosen deliberately)

---

## User Stories

**BE-02-S1:** As a new customer, I can register with my email, phone, full name, and password so that I have an account to make bookings.

**BE-02-S2:** As any registered user, I can log in with email and password and receive an access token and refresh token so that I can authenticate subsequent API requests.

**BE-02-S3:** As an authenticated user, I can silently exchange my expired access token using my refresh token so that I stay logged in without re-entering credentials.

**BE-02-S4:** As an authenticated user, I can log out and have my refresh token immediately invalidated so that my session cannot be reused from another device.

**BE-02-S5:** As a user who forgot their password, I can request a reset link via email and set a new password so that I can regain access to my account.

**BE-02-S6:** As an admin, I can create staff and manager accounts so that new employees can access the platform from their first day.

**BE-02-S7:** As an admin, I can deactivate a user account so that former employees immediately lose access.

**BE-02-S8:** As a developer, any protected endpoint automatically rejects requests with a missing or expired JWT with `401 Unauthorized`, so I never need to add auth checks inside business logic.

---

## Acceptance Criteria

- [ ] `POST /auth/register` creates a `User` (role: `customer`) + `Customer` profile record; returns `201` with `{ id, email, role }`
- [ ] `POST /auth/login` with valid credentials returns `200` with `{ accessToken, refreshToken, role }`; incorrect password returns `401`
- [ ] Access token expires after 30 minutes; refresh token is stored in Redis with `EX 604800` (7 days)
- [ ] `POST /auth/refresh` with a valid refresh token returns a new access token and rotates the refresh token
- [ ] `POST /auth/logout` deletes the refresh token from Redis; subsequent refresh attempts return `401`
- [ ] `POST /auth/password-reset/request` always returns `200` (no user enumeration); reset token expires in 1 hour
- [ ] `POST /auth/password-reset/confirm` with valid token updates `passwordHash` and invalidates the token
- [ ] Any protected route with no `Authorization` header returns `401`
- [ ] A customer JWT attempting to reach an admin-only route returns `403 Forbidden`
- [ ] Deactivated user (`isActive: false`) login attempt returns `401`
- [ ] Passwords stored as bcrypt hash (cost factor ≥ 12); plain text never logged or returned
- [ ] Rate limit on `/auth/login`: 10 attempts per minute per IP; excess returns `429`
- [ ] All auth endpoints covered by unit tests (happy path + error cases)

---

## Technical Notes

- JWT payload: `{ sub: userId, role, email, iat, exp }`
- Refresh token: `randomUUID()` stored as `refresh:{token} → userId` in Redis
- Password reset token: `randomUUID()` stored as `pwd_reset:{token} → userId` in Redis with 1-hour TTL
- `IPasswordHasher` port keeps bcryptjs out of the application layer — domain stays framework-free
- The `onRequest` hook marks public routes with `{ config: { public: true } }` on route options
- Never return `refreshToken` in the response body for cookie-based flows; the architecture stores it server-side in Redis with the token as the lookup key

---

## RBAC Matrix (reproduced from architecture)

| Action | Customer | Staff | Manager | Admin |
|--------|:--------:|:-----:|:-------:|:-----:|
| Register / Login | ✓ | ✓ | ✓ | ✓ |
| Manage own profile | ✓ | ✓ | ✓ | ✓ |
| View all customers | | | ✓ | ✓ |
| Create booking | ✓ | | ✓ | ✓ |
| Confirm / cancel any booking | | | ✓ | ✓ |
| Assign bay | | | ✓ | ✓ |
| Assign staff | | | ✓ | ✓ |
| Update service progress | | assigned only | ✓ | ✓ |
| Set bay status | | | ✓ | ✓ |
| Manage service catalogue | | | | ✓ |
| View reports | | | ✓ | ✓ |

---

## Definition of Done

- All acceptance criteria checked
- Unit tests for all use cases (mock repositories, mock token service)
- Integration test: full login → refresh → logout cycle against real Redis (Docker)
- RBAC guard tested: customer token on admin route returns `403`
- No secrets or tokens appear in any log output (verified via test)
