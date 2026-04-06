# FE-03 — API Client & State Management Foundation

| Field | Detail |
|-------|--------|
| Epic ID | FE-03 |
| Title | API Client & State Management Foundation |
| Priority | Critical |
| Depends On | FE-01 |
| Blocks | FE-02, FE-04, FE-05, FE-06, FE-07, FE-08, FE-09, FE-10, FE-11 |
| Estimated Effort | Medium |

---

## Summary

Build the shared data layer that every feature module depends on: the native `fetch` wrapper with silent token refresh, TanStack Query v5 client configuration and query key factory, Zustand stores for auth and UI state, and the server-side auth helper for Server Actions. This epic has no visible UI — it is pure infrastructure that unblocks all feature epics.

---

## Business Value

Without a well-designed API client:
- Every feature team would write their own auth header injection and 401-handling — leading to divergent, untestable code
- A single missed `Authorization` header would expose customer data or produce cryptic errors
- Silent token refresh is the mechanism that keeps staff logged in during a full workshop shift without interruption

This layer is the contract between the frontend and the backend — getting it right once means every feature built on top is automatically correct.

---

## Scope

### In Scope

**`lib/api-client.ts` — Native Fetch Wrapper**
- `apiFetch<T>(path, options)` — attaches `Authorization: Bearer` token from Zustand, unwraps `{ data, meta, error }` envelope, throws typed `ApiRequestError` on errors
- Silent 401 refresh: single `isRefreshing` flag + `refreshQueue` promise array — prevents concurrent refresh storms
- Next.js extended fetch options: `tags?: string[]`, `revalidate?: number | false` — passed through for Server Component and `'use cache'` calls
- `apiClient.get / post / put / patch / delete` shortcut methods
- `ApiRequestError` class with `message`, `code`, `status` fields
- `ApiResponse<T>` and `ApiError` TypeScript interfaces

**`lib/query-keys.ts` — Query Key Factory**
- Centralised, typed query key definitions for all domains:
  - `queryKeys.bookings.*` — all, mine, detail(id), availability(date), progress(id)
  - `queryKeys.bays.*` — all, detail(id), availability(date, slot)
  - `queryKeys.staff.*` — all, detail(id), free(date, slot), myJobs
  - `queryKeys.customers.*` — all, detail(id)
  - `queryKeys.serviceTypes.*` — active, all
  - `queryKeys.dashboard.*` — summary
  - `queryKeys.reports.*` — bookings(params), bayUtil(params), staffPerf(params)

**`lib/providers.tsx` — TanStack Query Setup**
- `QueryClientProvider` with `QueryClient` configured:
  - `defaultOptions.queries.staleTime: 60_000` (60s default stale time)
  - `defaultOptions.queries.retry: 1`
  - `defaultOptions.mutations.onError` — global error handler showing Sonner toast
- Silent refresh on app mount: checks token expiry and pre-emptively refreshes within 5-minute window
- `ReactQueryDevtools` in development only

**Zustand Stores**
- `features/auth/stores/auth.store.ts` — (defined here, used in FE-02):
  - State: `accessToken`, `refreshToken`, `user: JwtClaims | null`
  - Actions: `setTokens(access, refresh)` — decodes JWT with `jwt-decode`, `clearAuth()`, `isAuthenticated()`
  - Middleware: `persist` (localStorage key: `vss-auth`)
- `stores/ui.store.ts` — global UI state:
  - `sidebarOpen: boolean`, `toggleSidebar()`
  - `activeModal: string | null`, `openModal(id)`, `closeModal()`
  - `notificationBadgeCount: number`, `setNotificationCount(n)`

**`lib/auth-server.ts` — Server-Side Auth Helper**
- `getCurrentUserFromCookie(): Promise<JwtClaims | null>` — reads `access_token` cookie in Server Components and Server Actions; decodes and validates JWT without a Redis call
- Used by Server Actions to get `user.sub` and `user.role` before performing mutations
- Throws `unauthorized()` if no cookie; `forbidden()` if role mismatch

**`types/api.types.ts`**
- `ApiResponse<T>`, `ApiError`, `PaginationMeta`, `DateRange`

**`types/common.types.ts`**
- Shared enums and types: `BookingStatus`, `VehicleType`, `BayStatus`, `ServiceStage`, `UserRole`

### Out of Scope

- Feature-specific API modules (each belongs in its feature slice)
- Feature-specific Zod schemas (each belongs in its feature slice)
- Any UI components

---

## User Stories

**FE-03-S1:** As a developer, I can call `apiClient.get<Booking[]>('/bookings/me')` and receive a fully-typed `Booking[]` without writing any fetch boilerplate, so I can focus on feature logic.

**FE-03-S2:** As a developer, when the backend returns `401`, the API client automatically refreshes the token and retries the original request exactly once — without any code in the feature hook, so silent refresh works everywhere.

**FE-03-S3:** As a developer, I can pass `{ tags: ['booking-123'] }` to any `apiClient.get()` call inside a Server Component and Next.js applies its cache tag behaviour, so I get ISR invalidation for free.

**FE-03-S4:** As a developer, I can call `queryKeys.bookings.detail(id)` anywhere in the codebase and get the exact same `['bookings', id]` key, so TanStack Query cache invalidation is always consistent.

**FE-03-S5:** As a developer, I can write a Server Action and call `getCurrentUserFromCookie()` to get the authenticated user's claims without wiring auth checks manually, so every Server Action is protected consistently.

**FE-03-S6:** As a developer, unit tests for any hook that uses `apiClient` can mock the `apiFetch` function without a network call or a running backend, so tests are fast and reliable.

---

## Acceptance Criteria

- [ ] `apiFetch` attaches `Authorization: Bearer {token}` on every request that has a token in the Zustand store
- [ ] On `401` response: `apiFetch` calls `POST /auth/refresh`, updates Zustand store, retries the original request; subsequent 401 calls during the refresh are queued and resolved with the new token
- [ ] On refresh failure: Zustand store is cleared, user is redirected to `/login` via `window.location.href`
- [ ] `apiClient.get('/services', { tags: ['service-types'], revalidate: 600 })` produces a fetch call with `next: { tags: ['service-types'], revalidate: 600 }` options
- [ ] `ApiRequestError` is thrown with `code`, `message`, and `status` populated from the backend `{ error: { code, message } }` envelope
- [ ] `queryKeys` object is frozen (no mutation possible); all key functions are pure and deterministic
- [ ] `QueryClient` `staleTime` defaults to 60s; mutations globally show a Sonner toast on unhandled error
- [ ] `auth.store.ts` `isAuthenticated()` returns `false` when `user.exp * 1000 < Date.now()` (expired token)
- [ ] `getCurrentUserFromCookie()` returns `null` (not throws) when no cookie is present in a Server Component context; calling `unauthorized()` is left to the caller
- [ ] All types in `types/api.types.ts` and `types/common.types.ts` are exported and importable from `@/types/`
- [ ] No `any` types in `lib/api-client.ts` (enforced by TypeScript strict mode)

---

## Technical Notes

- `isRefreshing` and `refreshQueue` are module-level variables (not React state) — they persist for the lifetime of the browser tab and correctly guard concurrent requests
- `apiFetch` must NOT call `useAuthStore` as a React hook — it reads state via `useAuthStore.getState()` (Zustand's non-React accessor)
- The `tags` and `revalidate` options are only meaningful in Server Components (Node.js `fetch`); in the browser they are silently ignored by the native fetch API
- `getCurrentUserFromCookie()` uses `cookies()` from `next/headers` — this function is only callable in Server Components and Server Actions, not in Client Components
- `ReactQueryDevtools` is tree-shaken out of production builds automatically when imported as `import { ReactQueryDevtools } from '@tanstack/react-query-devtools'`

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `apiFetch` — happy path, 401 refresh path, concurrent 401 queuing, refresh failure clears auth
- Unit tests: `useAuthStore` — `setTokens`, `clearAuth`, `isAuthenticated` with expired/valid/null token
- Unit tests: `queryKeys` — all key functions return deterministic arrays
- Unit tests: `getCurrentUserFromCookie` — valid cookie, missing cookie, expired token
- No feature epic can proceed without this epic merged (enforced as PR dependency)
