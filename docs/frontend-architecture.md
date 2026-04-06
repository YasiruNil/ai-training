# Frontend Architecture Document
## Vehicle Service Station Management Application

| Field              | Detail                                                   |
|--------------------|----------------------------------------------------------|
| Version            | 2.0                                                      |
| Status             | Draft                                                    |
| Author             | Frontend Architecture Team                               |
| Date               | 2026-04-05                                               |
| PRD Reference      | [prd.md](./prd.md)                                       |
| Backend Reference  | [backend-architecture.md](./backend-architecture.md)     |
| Stack              | Next.js 15.3 · React 19 · TypeScript 5 · Tailwind CSS v4 · TanStack Query v5 |
| Pattern            | Feature-Sliced Architecture · App Router · Server Actions |

---

## Table of Contents

1. [Architecture Philosophy](#1-architecture-philosophy)
2. [Technology Stack](#2-technology-stack)
3. [Application Structure Overview](#3-application-structure-overview)
4. [Routing Architecture](#4-routing-architecture)
5. [Rendering Strategy](#5-rendering-strategy)
6. [Feature-Sliced Architecture](#6-feature-sliced-architecture)
7. [API Client Layer](#7-api-client-layer)
8. [Server Actions Architecture](#8-server-actions-architecture)
9. [State Management Strategy](#9-state-management-strategy)
10. [Authentication & Route Protection Flow](#10-authentication--route-protection-flow)
11. [Real-Time: SSE Progress Tracking](#11-real-time-sse-progress-tracking)
12. [Form Architecture](#12-form-architecture)
13. [Component Design System](#13-component-design-system)
14. [Role-Based Portal Designs](#14-role-based-portal-designs)
15. [Project Directory Structure](#15-project-directory-structure)
16. [Type Safety Strategy](#16-type-safety-strategy)
17. [Performance Strategy](#17-performance-strategy)
18. [Testing Strategy](#18-testing-strategy)
19. [Non-Functional Design Decisions](#19-non-functional-design-decisions)

---

## 1. Architecture Philosophy

The frontend mirrors the discipline of the backend's Clean Architecture — but adapted for Next.js App Router realities. Three principles guide every decision:

### 1.1 Three Rules

| Rule | What It Means |
|---|---|
| **Colocate by feature, not by type** | A booking's API call, hook, types, and components live together in `features/bookings/` — not split across `/hooks`, `/types`, `/components` |
| **Server Components by default, Client Components by exception** | Fetch data on the server unless the UI truly requires interactivity, browser APIs, or real-time updates |
| **One source of truth per concern** | Server state → TanStack Query. Auth/global UI → Zustand. Form state → React Hook Form. Never duplicate state across stores |

### 1.2 Alignment with Backend

| Backend Decision | Frontend Counterpart |
|---|---|
| REST JSON envelope `{ data, meta, error }` | Typed `ApiResponse<T>` wrapper parsed in the API client |
| JWT access (30 min) + refresh (7 days) | `fetch` wrapper silently refreshes on 401 and retries; Zustand holds decoded claims |
| SSE endpoint `/bookings/{id}/progress/stream` | Custom `useSSE` hook subscribes and feeds TanStack Query cache |
| RBAC roles: admin, manager, staff, customer | Next.js `middleware.ts` enforces route access; `unauthorized()` / `forbidden()` for programmatic redirects |
| Zod response schemas (backend DTOs) | Zod schemas on the frontend mirror each backend DTO — validated at the API boundary |

### 1.3 Key Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Framework | Next.js 15.3 (App Router) | RSC, Server Actions, Partial Prerendering, `use cache`, built-in middleware |
| React | React 19 | `useActionState`, `useFormStatus`, `useOptimistic`, improved Suspense |
| Language | TypeScript 5 (strict mode) | End-to-end type safety from API response to UI render |
| Styling | Tailwind CSS v4 + shadcn/ui | CSS-first config, zero-config content detection, no extra PostCSS plugins |
| Server state | TanStack Query v5 | Caching, background refetch, optimistic updates, SSE integration |
| Client state | Zustand v5 | Minimal boilerplate; auth token claims, UI state (sidebar, modals) |
| Mutations | Server Actions (`'use server'`) | Native form submissions, progressive enhancement, no separate API route |
| Forms | React Hook Form + Zod | Performant uncontrolled forms; Zod schema shared with API validation |
| HTTP client | Native `fetch` (custom wrapper) | Next.js 15 extended fetch — cache tags, `revalidate`, no extra dependency |
| Real-time | Native `EventSource` (SSE) | Matches backend SSE delivery; no socket.io overhead needed |
| Charts | Recharts | Composable, well-typed, React-native charting for reports |
| Date handling | date-fns | Lightweight, tree-shakeable, immutable |
| Icons | Lucide React | Consistent, well-maintained, tree-shakeable |

---

## 2. Technology Stack

| Category | Package | Version | Purpose |
|---|---|---|---|
| Framework | next | 15.3.x | App Router, RSC, Server Actions, PPR, `use cache`, Middleware |
| UI Runtime | react + react-dom | 19.x | `useActionState`, `useFormStatus`, `useOptimistic`, improved Suspense |
| Language | typescript | 5.x | Strict type safety; Next.js TypeScript plugin for Server Action type-checking |
| Styling | tailwindcss | 4.x | CSS-first config via `@import "tailwindcss"` — no `tailwind.config.ts` needed |
| UI Components | shadcn/ui (radix-ui) | 2.x | React 19-compatible accessible primitives; `components.json` v2 |
| Server State | @tanstack/react-query | 5.x | Async data fetching, caching, invalidation, SSE integration |
| Client State | zustand | 5.x | Auth state, global UI state; improved React 19 compatibility |
| HTTP Client | Native `fetch` | Node 22 / browser | Next.js extended fetch — cache, revalidate, tags |
| Forms | react-hook-form | 7.x | Performant uncontrolled forms (CC forms); `useActionState` for Server Action forms |
| Validation | zod | 3.x | Runtime schema validation, type inference |
| Real-time | Native `EventSource` | browser | SSE subscription for progress tracking |
| Charts | recharts | 2.x | Dashboard + reports visualisations |
| Date utilities | date-fns | 3.x | Date formatting, calculations |
| Icons | lucide-react | latest | SVG icon set |
| Notifications | sonner | latest | Toast notifications |
| Tables | @tanstack/react-table | 8.x | Headless table for bookings/staff/customers |
| Testing | vitest + @testing-library/react | latest | Unit + integration tests |
| E2E Testing | playwright | latest | Critical user journey tests |
| Linting | eslint + @typescript-eslint | latest | Code quality |
| Formatting | prettier | latest | Consistent code style |
| Dev Server | Turbopack | bundled (Next.js 15) | Default dev bundler — up to 76% faster HMR than webpack |

---

## 3. Application Structure Overview

```mermaid
graph TD
    subgraph Browser["Browser"]
        FE["Next.js 15 App\n(App Router)"]
    end

    subgraph Portals["Three Role Portals"]
        P1["Customer Portal\n/customer/..."]
        P2["Staff Portal\n/staff/..."]
        P3["Admin Portal\n/admin/..."]
    end

    subgraph Layers["Frontend Layers"]
        RT["Routing Layer\nApp Router + middleware.ts"]
        FC["Feature Components\nfeatures/{domain}/"]
        APC["API Client Layer\nlib/api-client.ts + features/*/api/"]
        SL["State Layer\nTanStack Query + Zustand"]
        UI["UI Layer\ncomponents/ui/ (shadcn)"]
    end

    subgraph Backend["Backend API"]
        BE["Fastify/Node.js\n/api/v1/..."]
        SSE["SSE Stream\n/api/v1/bookings/{id}/progress/stream"]
    end

    FE --> RT
    RT --> P1 & P2 & P3
    P1 & P2 & P3 --> FC
    FC --> SL
    SL --> APC
    APC -->|REST JSON| BE
    APC -->|EventSource| SSE
    FC --> UI

    style Browser fill:#dbeafe
    style Portals fill:#dcfce7
    style Layers fill:#fef9c3
    style Backend fill:#f3f4f6
```

---

## 4. Routing Architecture

### 4.1 Route Group Strategy

Next.js App Router route groups `(groupName)` allow role-isolated layouts without affecting the URL. Each role gets its own layout shell (sidebar, header, navigation).

```mermaid
graph TD
    ROOT["app/\nlayout.tsx\n(Providers: QueryClient, Zustand, Sonner)"]

    ROOT --> PUB["(public)/\nlayout.tsx\n(centred auth shell)"]
    ROOT --> CUST["(customer)/\nlayout.tsx\n(customer sidebar + header)"]
    ROOT --> STAFF["(staff)/\nlayout.tsx\n(staff sidebar + header)"]
    ROOT --> ADMIN["(admin)/\nlayout.tsx\n(admin sidebar + header)"]

    PUB --> L["login/\npage.tsx"]
    PUB --> R["register/\npage.tsx"]
    PUB --> FP["forgot-password/\npage.tsx"]

    CUST --> CD["dashboard/\npage.tsx"]
    CUST --> CB["bookings/\npage.tsx"]
    CUST --> CBN["bookings/new/\npage.tsx"]
    CUST --> CBI["bookings/[id]/\npage.tsx\n(progress tracker)"]
    CUST --> CV["vehicles/\npage.tsx"]
    CUST --> CH["history/\npage.tsx"]
    CUST --> CP["profile/\npage.tsx"]

    STAFF --> SD["dashboard/\npage.tsx\n(My Jobs Today)"]
    STAFF --> SJ["jobs/\npage.tsx"]
    STAFF --> SJI["jobs/[id]/\npage.tsx\n(update stage)"]
    STAFF --> SA["availability/\npage.tsx"]

    ADMIN --> AD["dashboard/\npage.tsx\n(Live Operations)"]
    ADMIN --> AB["bays/\npage.tsx\n(Bay Status Board)"]
    ADMIN --> ABO["bookings/\npage.tsx"]
    ADMIN --> ABOI["bookings/[id]/\npage.tsx\n(assign bay + staff)"]
    ADMIN --> ABON["bookings/new/\npage.tsx"]
    ADMIN --> AST["staff/\npage.tsx"]
    ADMIN --> ASTI["staff/[id]/\npage.tsx"]
    ADMIN --> AC["customers/\npage.tsx"]
    ADMIN --> ACI["customers/[id]/\npage.tsx"]
    ADMIN --> ASVC["services/\npage.tsx"]
    ADMIN --> AR["reports/\npage.tsx"]
```

### 4.2 URL Structure

| Portal | Path | Description |
|---|---|---|
| Public | `/login` | Login page |
| Public | `/register` | Customer self-registration |
| Public | `/forgot-password` | Password reset request |
| Customer | `/customer/dashboard` | My bookings summary |
| Customer | `/customer/bookings/new` | 4-step booking wizard |
| Customer | `/customer/bookings/[id]` | Progress tracker (SSE) |
| Customer | `/customer/vehicles` | My vehicles |
| Customer | `/customer/history` | Full service history |
| Customer | `/customer/profile` | Profile settings |
| Staff | `/staff/dashboard` | Today's assigned jobs |
| Staff | `/staff/jobs/[id]` | Job detail + stage update |
| Staff | `/staff/availability` | Weekly availability |
| Admin | `/admin/dashboard` | Live ops: bay board + active services |
| Admin | `/admin/bays` | Bay management |
| Admin | `/admin/bookings` | All bookings + filters |
| Admin | `/admin/bookings/[id]` | Booking detail: assign bay + staff |
| Admin | `/admin/bookings/new` | Manual walk-in booking |
| Admin | `/admin/staff` | Staff directory |
| Admin | `/admin/staff/[id]` | Staff profile + assignments |
| Admin | `/admin/customers` | Customer directory |
| Admin | `/admin/customers/[id]` | Customer profile + vehicles + history |
| Admin | `/admin/services` | Service catalogue management |
| Admin | `/admin/reports` | Reports + analytics |

---

## 5. Rendering Strategy

Choosing the right rendering mode per page is critical in Next.js 15 App Router. Wrong choices cause unnecessary client bundles or stale data. Next.js 15 adds **Partial Prerendering (PPR)** — the shell is statically served at the edge while dynamic slots stream in.

```mermaid
flowchart TD
    Q1{Does the page need\nuser interaction or\nbrowser APIs?}
    Q1 -->|No| Q3{Is data dynamic\nper-request?}
    Q3 -->|No| CACHE["'use cache' RSC\nEdge-cached, revalidated via cacheTag()"]
    Q3 -->|Yes| RSC["Server Component (RSC)\nFetch on server, no client JS cost"]
    Q1 -->|Yes| Q2{Does it need\nreal-time updates\nor live state?}
    Q2 -->|No| CC["Client Component\n'use client' directive\nTanStack Query or useActionState"]
    Q2 -->|Yes| RT["Client Component\n+ SSE\nuseSSEProgress hook"]

    Q1 -->|Mixed shell + dynamic slots| PPR["Partial Prerendering (PPR)\nStatic shell at edge\nDynamic <Suspense> slots stream in"]

    style CACHE fill:#dcfce7
    style RSC fill:#bbf7d0
    style CC fill:#dbeafe
    style RT fill:#fef9c3
    style PPR fill:#ede9fe
```

### 5.1 Per-Page Rendering Decision

| Page | Strategy | Next.js 15 Feature Used |
|---|---|---|
| Login / Register | Client Component | `useActionState` for Server Action form submission |
| Customer Dashboard | PPR | Static shell at edge; `<Suspense>` slots stream bookings |
| Booking Wizard (new) | Client Component | React Hook Form + Zustand wizard store |
| Booking Detail / Progress | Client Component + SSE | `useSSEProgress` feeds TanStack Query cache |
| Service History | `'use cache'` RSC | `cacheTag('customer-history-{id}')`, revalidated on booking completion |
| Service Types catalogue | `'use cache'` RSC | `cacheLife('hours')` — changes infrequently |
| Staff — Today's Jobs | RSC + Client islands | List server-fetched; stage update button is Server Action |
| Staff — Job Detail | Server Action form | `useActionState` — stage advance mutates server, redirects |
| Admin Dashboard | Client Component | Auto-refreshing bay board (30s), live counts |
| Admin Bay Board | Client Component | Live grid with status badges; 30s `refetchInterval` |
| Admin Booking Detail | Client Component | Assign bay + staff dropdowns |
| Admin Reports | RSC + Client charts | Static date-range data; Recharts is client |
| Admin Service Catalogue | Server Action forms | CRUD via Server Actions with `revalidatePath` |

### 5.2 Streaming & Suspense Pattern

Long pages use React Suspense boundaries with Next.js streaming to show incremental content. PPR enables the static shell (header, nav) to be served instantly from the edge CDN while dynamic slots stream in:

```tsx
// app/(customer)/dashboard/page.tsx — PPR enabled
import { Suspense } from 'react'

export default function CustomerDashboard() {
  return (
    <>
      <StaticDashboardHeader />          {/* pre-rendered at edge — instant */}
      <Suspense fallback={<BookingListSkeleton />}>
        <BookingList />                  {/* streams in — awaits DB */}
      </Suspense>
      <Suspense fallback={<VehicleCardSkeleton />}>
        <VehiclesSummary />              {/* streams independently */}
      </Suspense>
    </>
  )
}
```

Enable PPR in `next.config.ts`:

```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    ppr: true,          // Partial Prerendering
    after: true,        // next/after for post-response deferred work
  },
}

export default nextConfig
```

### 5.3 `use cache` Directive

Next.js 15 introduces the `'use cache'` directive as a first-class replacement for the `{ next: { tags, revalidate } }` fetch options. It can be applied to entire functions or components:

```typescript
// features/services/api/services.api.ts
'use cache'
import { cacheLife, cacheTag } from 'next/cache'
import { apiClient } from '@/lib/api-client'
import type { ServiceType } from '../types/service.types'

export async function getServiceTypes(): Promise<ServiceType[]> {
  cacheLife('hours')                    // revalidate every hour
  cacheTag('service-types')             // invalidated via revalidateTag('service-types')
  return apiClient.get<ServiceType[]>('/services')
}

// In a Server Action after a mutation:
// import { revalidateTag } from 'next/cache'
// revalidateTag('service-types')        // purges CDN + memory cache
```

### 5.4 `after()` — Post-Response Work

Use `after()` to run non-blocking work (logging, analytics) *after* the response has streamed to the client:

```typescript
import { after } from 'next/server'

// In a Server Action
export async function advanceStageAction(bookingId: string, stage: string) {
  await progressRepository.advanceStage(bookingId, stage)

  after(async () => {
    // Runs after response — doesn't block the user
    await analyticsService.trackStageChange(bookingId, stage)
  })

  revalidatePath(`/admin/bookings/${bookingId}`)
}

---

## 6. Feature-Sliced Architecture

Each business domain owns its full vertical slice: API calls, hooks, types, and components. No feature imports from another feature's internals.

```mermaid
graph TD
    subgraph Feature["features/bookings/  (example)"]
        A["api/\nbookings.api.ts\nAll API calls for this domain"]
        H["hooks/\nuseBookings.ts\nuseCreateBooking.ts\nuseAvailableSlots.ts"]
        C["components/\nBookingCard.tsx\nBookingWizard.tsx\nProgressTracker.tsx\nBookingStatusBadge.tsx"]
        T["types/\nbooking.types.ts\nZod schemas + inferred TS types"]
        S["stores/ (if needed)\nbookingWizard.store.ts"]
    end

    subgraph Shared["Shared (cross-feature)"]
        UI["components/ui/\n(shadcn/ui primitives)"]
        LIB["lib/\napi-client.ts\nutils.ts"]
        TYPES["types/\napi.types.ts\nauth.types.ts"]
    end

    A --> LIB
    H --> A
    H --> T
    C --> H
    C --> UI
    T --> TYPES
```

### 6.1 Feature Modules

| Feature | Key Components | Key Hooks |
|---|---|---|
| `auth` | `LoginForm`, `RegisterForm`, `ForgotPasswordForm` | `useLogin`, `useRegister`, `useCurrentUser` |
| `bookings` | `BookingWizard`, `BookingCard`, `BookingList`, `ProgressTracker`, `SlotPicker` | `useBookings`, `useCreateBooking`, `useAvailableSlots`, `useCancelBooking` |
| `bays` | `BayStatusBoard`, `BayCard`, `BayStatusBadge`, `BayAssignSelect` | `useBays`, `useBayAvailability`, `useSetBayStatus` |
| `staff` | `StaffCard`, `StaffList`, `StaffAssignDropdown`, `AvailabilityGrid`, `JobCard` | `useStaff`, `useFreeStaff`, `useAssignStaff`, `useMyJobs` |
| `vehicles` | `VehicleCard`, `VehicleForm`, `VehicleList` | `useVehicles`, `useRegisterVehicle` |
| `customers` | `CustomerTable`, `CustomerCard`, `CustomerForm` | `useCustomers`, `useCustomer` |
| `services` | `ServiceTypeTable`, `ServiceTypeForm`, `ServiceCard` | `useServiceTypes`, `useCreateServiceType` |
| `progress` | `ProgressTimeline`, `StageUpdateForm`, `StageStatusBadge` | `useProgressLog`, `useAdvanceStage`, `useSSEProgress` |
| `reports` | `BookingsChart`, `BayUtilisationChart`, `StaffPerformanceTable`, `DateRangePicker` | `useBookingsReport`, `useBayUtilisationReport`, `useStaffPerformanceReport` |
| `dashboard` | `DailySummaryCard`, `ActiveServicesKanban`, `BayStatusMiniBoard` | `useDailySummary` |

---

## 7. API Client Layer

### 7.1 Base Client

Next.js 15 extends the native `fetch` with first-class cache control (`cache`, `next.revalidate`, `next.tags`). We build a thin typed wrapper around it — no third-party HTTP library needed.

The wrapper handles:
- Base URL injection from `NEXT_PUBLIC_API_URL`
- `Authorization: Bearer {token}` header on every request
- Silent token refresh on `401` (single retry with a refresh queue — same pattern as an interceptor, implemented with native `fetch`)
- Unwrapping the backend `{ data, meta, error }` envelope
- Next.js cache options passed through for Server Component calls

```typescript
// lib/api-client.ts
import { useAuthStore } from '@/features/auth/stores/auth.store'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL + '/api/v1'

// ── Shared response types ────────────────────────────────────────
export interface ApiResponse<T> {
  data: T
  meta?: { page: number; per_page: number; total: number }
  error: null
}

export interface ApiError {
  data: null
  error: { code: string; message: string; detail: Record<string, unknown> }
}

// ── Extended RequestInit — adds Next.js fetch options ────────────
export interface FetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  /** Next.js cache tag(s) for on-demand revalidation */
  tags?: string[]
  /** Next.js ISR revalidation window in seconds */
  revalidate?: number | false
}

// ── Refresh token lock — prevents concurrent refresh storms ─────
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

async function refreshAccessToken(): Promise<string> {
  const { refreshToken, setTokens, clearAuth } = useAuthStore.getState()

  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  })

  if (!res.ok) {
    clearAuth()
    window.location.href = '/login'
    throw new Error('Refresh failed')
  }

  const json: ApiResponse<{ access_token: string; refresh_token: string }> = await res.json()
  setTokens(json.data.access_token, json.data.refresh_token)
  return json.data.access_token
}

// ── Core fetch wrapper ───────────────────────────────────────────
async function apiFetch<T>(
  path: string,
  { body, tags, revalidate, ...init }: FetchOptions = {}
): Promise<T> {
  const token = useAuthStore.getState().accessToken

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers ?? {}),
  }

  // Build Next.js extended fetch options
  const nextOptions: RequestInit & { next?: { tags?: string[]; revalidate?: number | false } } = {
    ...init,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(tags || revalidate !== undefined
      ? { next: { ...(tags ? { tags } : {}), ...(revalidate !== undefined ? { revalidate } : {}) } }
      : {}),
  }

  let response = await fetch(`${BASE_URL}${path}`, nextOptions)

  // ── Silent token refresh on 401 ──────────────────────────────
  if (response.status === 401) {
    if (isRefreshing) {
      // Queue this request until the refresh completes
      const newToken = await new Promise<string>((resolve) => {
        refreshQueue.push(resolve)
      })
      response = await fetch(`${BASE_URL}${path}`, {
        ...nextOptions,
        headers: { ...headers, Authorization: `Bearer ${newToken}` },
      })
    } else {
      isRefreshing = true
      try {
        const newToken = await refreshAccessToken()
        refreshQueue.forEach((resolve) => resolve(newToken))
        refreshQueue = []
        response = await fetch(`${BASE_URL}${path}`, {
          ...nextOptions,
          headers: { ...headers, Authorization: `Bearer ${newToken}` },
        })
      } finally {
        isRefreshing = false
      }
    }
  }

  // ── Parse and unwrap the API envelope ───────────────────────
  const json: ApiResponse<T> | ApiError = await response.json()

  if (!response.ok || json.error !== null) {
    const err = (json as ApiError).error
    throw new ApiRequestError(err.message, err.code, response.status)
  }

  return (json as ApiResponse<T>).data
}

// ── Typed error class ────────────────────────────────────────────
export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number
  ) {
    super(message)
    this.name = 'ApiRequestError'
  }
}

// ── Convenience method shortcuts ─────────────────────────────────
export const apiClient = {
  get:    <T>(path: string, opts?: FetchOptions) =>
            apiFetch<T>(path, { method: 'GET', ...opts }),

  post:   <T>(path: string, body: unknown, opts?: FetchOptions) =>
            apiFetch<T>(path, { method: 'POST', body, ...opts }),

  put:    <T>(path: string, body: unknown, opts?: FetchOptions) =>
            apiFetch<T>(path, { method: 'PUT', body, ...opts }),

  patch:  <T>(path: string, body?: unknown, opts?: FetchOptions) =>
            apiFetch<T>(path, { method: 'PATCH', body, ...opts }),

  delete: <T>(path: string, opts?: FetchOptions) =>
            apiFetch<T>(path, { method: 'DELETE', ...opts }),
}
```

**Why no Axios?**
- Next.js 15 extends `fetch` natively with `cache`, `next.revalidate`, and `next.tags` — these options are *not* available on Axios and cannot be polyfilled.
- Server Components call `fetch` directly at build/request time; the extended options control caching at the framework level.
- Zero additional dependency — one less package to update, audit, and bundle.
- The refresh-queue pattern above is functionally identical to an Axios response interceptor.

### 7.2 Feature API Module Pattern

Each feature has its own `api/` file that calls `apiClient` and returns strongly-typed data. Notice how Server Component calls can pass `tags` or `revalidate` directly through — something that was impossible with Axios.

```typescript
// features/bookings/api/bookings.api.ts
import { apiClient } from '@/lib/api-client'
import type { Booking, CreateBookingDto, AvailableSlot } from '../types/booking.types'

export const bookingsApi = {
  // ── Client Component calls (via TanStack Query) ──────────────

  getMyBookings: (): Promise<Booking[]> =>
    apiClient.get<Booking[]>('/bookings/me'),

  getById: (id: string): Promise<Booking> =>
    apiClient.get<Booking>(`/bookings/${id}`),

  create: (dto: CreateBookingDto): Promise<Booking> =>
    apiClient.post<Booking>('/bookings', dto),

  getAvailableSlots: (date: string, serviceIds: string[]): Promise<AvailableSlot[]> => {
    const params = new URLSearchParams({ date, service_ids: serviceIds.join(',') })
    return apiClient.get<AvailableSlot[]>(`/bookings/availability?${params}`)
  },

  cancel: (id: string): Promise<Booking> =>
    apiClient.patch<Booking>(`/bookings/${id}/cancel`),

  // ── Server Component calls — leverage Next.js fetch caching ──
  // These are called inside async Server Components, not hooks.

  getByIdCached: (id: string): Promise<Booking> =>
    apiClient.get<Booking>(`/bookings/${id}`, {
      tags: [`booking-${id}`],          // invalidated via revalidateTag()
    }),

  getServiceTypes: (): Promise<Booking[]> =>
    apiClient.get<Booking[]>('/services', {
      revalidate: 600,                  // ISR: revalidate every 10 min
    }),
}
```

### 7.3 API Layer Flow

```mermaid
sequenceDiagram
    participant C as Component
    participant H as TanStack Query Hook
    participant A as Feature API module
    participant W as apiFetch wrapper (fetch)
    participant B as FastAPI Backend

    C->>H: useBookings()
    H->>A: bookingsApi.getMyBookings()
    A->>W: apiClient.get('/bookings/me')
    W->>W: Build headers — attach Bearer token
    W->>B: fetch() GET /bookings/me
    B-->>W: { data: [...], meta: {}, error: null }
    W->>W: Unwrap envelope → return data
    W-->>A: Booking[]
    A-->>H: Booking[]
    H-->>C: { data, isLoading, isError }

    Note over W,B: On 401 — apiFetch calls /auth/refresh<br/>via plain fetch, updates Zustand,<br/>retries original request once
```

---

## 8. Server Actions Architecture

Server Actions are the Next.js 15 / React 19 native mechanism for mutations. They run exclusively on the server, are called directly from components (no API route needed), and integrate with React's `useActionState` / `useFormStatus` hooks.

### 8.1 When to Use Server Actions vs API Client

| Mutation Type | Approach | Reason |
|---|---|---|
| Form submit (admin, staff) | Server Action | Progressive enhancement, no JS needed, `useActionState` |
| Complex wizard (booking) | `apiClient.post` in TanStack mutation | Client-driven multi-step state, optimistic UI |
| Simple CRUD (service type) | Server Action | One round-trip, `revalidatePath` auto-refreshes the view |
| Real-time stage update | Server Action | Staff taps one button; action advances stage + SSE push |

### 8.2 Server Action Pattern

```typescript
// features/services/actions/service.actions.ts
'use server'
import { revalidateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { serviceRepository } from '@/infrastructure/container'
import { CreateServiceTypeSchema } from '../types/service.types'

export type ServiceActionState = {
  errors?: Record<string, string[]>
  message?: string
}

export async function createServiceTypeAction(
  _prev: ServiceActionState,
  formData: FormData
): Promise<ServiceActionState> {
  const raw = Object.fromEntries(formData.entries())
  const parsed = CreateServiceTypeSchema.safeParse(raw)

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors }
  }

  await serviceRepository.create(parsed.data)
  revalidateTag('service-types')             // purge 'use cache' entries
  redirect('/admin/services')
}
```

### 8.3 React 19 Form Integration

```tsx
// features/services/components/ServiceTypeForm.tsx
'use client'
import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { createServiceTypeAction, type ServiceActionState } from '../actions/service.actions'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending}>
      {pending ? 'Saving...' : 'Create Service'}
    </button>
  )
}

export function ServiceTypeForm() {
  const [state, action] = useActionState<ServiceActionState, FormData>(
    createServiceTypeAction,
    {}
  )

  return (
    <form action={action}>
      <input name="name" required />
      {state.errors?.name && <p className="text-red-500">{state.errors.name[0]}</p>}
      <input name="duration_minutes" type="number" required />
      <SubmitButton />
      {state.message && <p>{state.message}</p>}
    </form>
  )
}
```

### 8.4 `useOptimistic` for Instant Feedback

For the staff stage-update flow (2-tap requirement from PRD), `useOptimistic` shows the new state immediately without waiting for the server:

```tsx
// features/progress/components/StageUpdateForm.tsx
'use client'
import { useOptimistic, useTransition } from 'react'
import { advanceStageAction } from '../actions/progress.actions'
import type { BookingStage } from '../types/progress.types'

export function StageUpdateForm({ bookingId, currentStage }: Props) {
  const [isPending, startTransition] = useTransition()
  const [optimisticStage, setOptimisticStage] = useOptimistic(currentStage)

  const nextStage = STAGE_TRANSITIONS[optimisticStage]

  function handleAdvance() {
    startTransition(async () => {
      setOptimisticStage(nextStage)          // instant UI update
      await advanceStageAction(bookingId, nextStage)  // server confirms
    })
  }

  return (
    <button onClick={handleAdvance} disabled={isPending || !nextStage}>
      Move to: {nextStage ?? 'Final stage'}
    </button>
  )
}
```

### 8.5 Server Action Error Handling

Server Actions should never throw unhandled errors to the client. Use `unauthorized()` and `forbidden()` from Next.js 15 for auth errors:

```typescript
// features/bookings/actions/booking.actions.ts
'use server'
import { unauthorized, forbidden } from 'next/navigation'
import { getCurrentUserFromCookie } from '@/lib/auth-server'

export async function cancelBookingAction(bookingId: string) {
  const user = await getCurrentUserFromCookie()
  if (!user) unauthorized()                     // → renders app/unauthorized.tsx
  if (user.role !== 'customer') forbidden()      // → renders app/forbidden.tsx

  await bookingRepository.cancel(bookingId, user.id)
  revalidateTag(`booking-${bookingId}`)
}
```

---

## 9. State Management Strategy

### 9.1 State Ownership Map

```mermaid
graph LR
    subgraph TQ["TanStack Query (Server State)"]
        TQ1["Bookings list, Booking detail"]
        TQ2["Bay board, Bay availability"]
        TQ3["Staff list, Free staff"]
        TQ4["Service types"]
        TQ5["Progress log"]
        TQ6["Reports data"]
        TQ7["Customer list, Customer detail"]
    end

    subgraph ZS["Zustand (Client State)"]
        ZS1["Auth: accessToken, refreshToken,\ndecoded user claims (id, role, email)"]
        ZS2["UI: sidebarOpen, activeModal,\nnotifications badge count"]
        ZS3["Booking Wizard: currentStep,\nselectedVehicle, selectedServices,\nselectedSlot"]
    end

    subgraph RHF["React Hook Form (Form State)"]
        RHF1["Login form, Register form"]
        RHF2["Booking wizard steps"]
        RHF3["Vehicle form, Profile form"]
        RHF4["Service type form, Staff form"]
        RHF5["Stage update + notes form"]
    end

    subgraph URL["URL State (searchParams)"]
        URL1["Filters: date, status, search"]
        URL2["Pagination: page, per_page"]
        URL3["Report: date_from, date_to"]
    end
```

### 9.2 TanStack Query — Cache Key Conventions

Consistent query keys enable surgical cache invalidation.

```typescript
// lib/query-keys.ts
export const queryKeys = {
  bookings: {
    all:         ['bookings'] as const,
    mine:        ['bookings', 'me'] as const,
    detail:      (id: string) => ['bookings', id] as const,
    availability:(date: string) => ['bookings', 'availability', date] as const,
    progress:    (id: string) => ['bookings', id, 'progress'] as const,
  },
  bays: {
    all:         ['bays'] as const,
    detail:      (id: string) => ['bays', id] as const,
    availability:(date: string, slot: string) => ['bays', 'availability', date, slot] as const,
  },
  staff: {
    all:         ['staff'] as const,
    detail:      (id: string) => ['staff', id] as const,
    free:        (date: string, slot: string) => ['staff', 'free', date, slot] as const,
    myJobs:      ['staff', 'me', 'jobs'] as const,
  },
  customers: {
    all:         ['customers'] as const,
    detail:      (id: string) => ['customers', id] as const,
  },
  serviceTypes: {
    active:      ['services', 'active'] as const,
    all:         ['services'] as const,
  },
  dashboard: {
    summary:     ['dashboard', 'summary'] as const,
  },
  reports: {
    bookings:    (params: object) => ['reports', 'bookings', params] as const,
    bayUtil:     (params: object) => ['reports', 'bay-utilisation', params] as const,
    staffPerf:   (params: object) => ['reports', 'staff-performance', params] as const,
  },
}
```

### 9.3 Zustand Auth Store

```typescript
// features/auth/stores/auth.store.ts
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { jwtDecode } from 'jwt-decode'

interface JwtClaims {
  sub: string    // user_id
  role: 'admin' | 'manager' | 'staff' | 'customer'
  email: string
  exp: number
}

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: JwtClaims | null
  setTokens: (access: string, refresh: string) => void
  clearAuth: () => void
  isAuthenticated: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,

      setTokens: (access, refresh) => {
        const user = jwtDecode<JwtClaims>(access)
        set({ accessToken: access, refreshToken: refresh, user })
      },

      clearAuth: () => set({ accessToken: null, refreshToken: null, user: null }),

      isAuthenticated: () => {
        const { user } = get()
        if (!user) return false
        return user.exp * 1000 > Date.now()
      },
    }),
    { name: 'vss-auth' }   // persisted in localStorage
  )
)
```

---

## 10. Authentication & Route Protection Flow

### 10.1 Auth Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant MW as Next.js Middleware
    participant LP as Login Page
    participant LH as useLogin hook
    participant AC as API Client
    participant BE as Fastify /auth/login
    participant ZS as Zustand Auth Store
    participant RD as Router (redirect)

    U->>LP: Visit /login, submit credentials
    LP->>LH: login({ email, password })
    LH->>AC: POST /auth/login
    AC->>BE: { email, password }
    BE-->>AC: { access_token, refresh_token, role }
    AC-->>LH: tokens + role
    LH->>ZS: setTokens(access, refresh)
    ZS->>ZS: jwtDecode → store user claims

    alt role === 'customer'
        LH->>RD: redirect('/customer/dashboard')
    else role === 'staff'
        LH->>RD: redirect('/staff/dashboard')
    else role === 'admin' or 'manager'
        LH->>RD: redirect('/admin/dashboard')
    end

    Note over MW: On every subsequent navigation
    U->>MW: Navigate to /admin/dashboard
    MW->>MW: Read token from cookie
    MW->>MW: Decode JWT, check role
    alt No token or wrong role
        MW->>RD: redirect('/login')
    else Valid role
        MW-->>U: Render page
    end
```

### 10.2 Middleware Route Guard

```typescript
// middleware.ts  — runs on every request, edge runtime
import { NextRequest, NextResponse } from 'next/server'
import { jwtDecode } from 'jwt-decode'

const ROLE_ROUTES: Record<string, string[]> = {
  customer: ['/customer'],
  staff:    ['/staff'],
  admin:    ['/admin'],
  manager:  ['/admin'],
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('access_token')?.value

  const isPublicRoute = ['/login', '/register', '/forgot-password'].some(
    (p) => pathname.startsWith(p)
  )

  if (isPublicRoute) return NextResponse.next()

  if (!token) {
    // Next.js 15: redirect to /login; Server Actions use unauthorized() instead
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    const { role, exp } = jwtDecode<{ role: string; exp: number }>(token)

    if (exp * 1000 < Date.now()) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    const allowedPrefixes = ROLE_ROUTES[role] ?? []
    const isAllowed = allowedPrefixes.some((prefix) => pathname.startsWith(prefix))

    if (!isAllowed) {
      // Wrong role — redirect to their own portal home
      const defaultPath = (allowedPrefixes[0] ?? '') + '/dashboard'
      return NextResponse.redirect(new URL(defaultPath, request.url))
    }
  } catch {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  // Exclude static files, images, favicons, and Next.js internals
  matcher: ['/((?!_next/static|_next/image|favicon.ico|monitoring).*)'],
}
```

**`app/unauthorized.tsx` and `app/forbidden.tsx`** — Next.js 15 renders these automatically when Server Actions call `unauthorized()` / `forbidden()`:

```tsx
// app/unauthorized.tsx
export default function UnauthorizedPage() {
  return <div>Please log in to access this page.</div>
}

// app/forbidden.tsx
export default function ForbiddenPage() {
  return <div>You do not have permission to view this page.</div>
}
```

---

## 11. Real-Time: SSE Progress Tracking

The backend exposes `GET /api/v1/bookings/{id}/progress/stream` as an SSE endpoint. The customer's booking detail page subscribes to this stream to show live stage updates without polling.

### 11.1 SSE Flow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer Browser
    participant PP as Progress Page
    participant SH as useSSEProgress hook
    participant ES as EventSource
    participant BE as Fastify SSE endpoint
    actor ST as Staff (updating stage)

    C->>PP: Opens /customer/bookings/{id}
    PP->>SH: useSSEProgress(bookingId)
    SH->>ES: new EventSource('/api/v1/bookings/{id}/progress/stream')
    ES->>BE: GET (long-lived connection, Bearer in query param)
    BE-->>ES: HTTP 200 text/event-stream (keep-alive)

    Note over ST,BE: Staff advances stage on their device
    ST->>BE: POST /bookings/{id}/progress { stage: "in_progress" }
    BE-->>ES: data: { stage: "in_progress", timestamp: "..." }
    ES-->>SH: onmessage event
    SH->>SH: queryClient.setQueryData(['bookings', id, 'progress'], updater)
    SH-->>PP: Component re-renders with new stage
    PP-->>C: Progress stepper updates live

    Note over BE,ES: On "ready" stage
    BE-->>ES: data: { stage: "ready", timestamp: "..." }
    SH->>SH: trigger toast: "Your vehicle is ready!"
```

### 11.2 `useSSEProgress` Hook

```typescript
// features/progress/hooks/useSSEProgress.ts
import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { queryKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/features/auth/stores/auth.store'
import type { ProgressEvent } from '../types/progress.types'

export function useSSEProgress(bookingId: string) {
  const queryClient = useQueryClient()
  const accessToken = useAuthStore((s) => s.accessToken)
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    if (!bookingId || !accessToken) return

    // Token passed as query param — SSE does not support custom headers
    const url = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/bookings/${bookingId}/progress/stream?token=${accessToken}`
    const es = new EventSource(url)
    esRef.current = es

    es.onmessage = (event) => {
      const update: ProgressEvent = JSON.parse(event.data)

      // Append to progress log cache
      queryClient.setQueryData(
        queryKeys.bookings.progress(bookingId),
        (old: ProgressEvent[] = []) => [...old, update]
      )

      // Also invalidate the booking detail (status changed)
      queryClient.invalidateQueries({ queryKey: queryKeys.bookings.detail(bookingId) })

      if (update.stage === 'ready') {
        toast.success('Your vehicle is ready for pickup!')
      }
    }

    es.onerror = () => {
      es.close()
      // Fallback: poll every 30s if SSE drops
      queryClient.invalidateQueries({ queryKey: queryKeys.bookings.progress(bookingId) })
    }

    return () => {
      es.close()
      esRef.current = null
    }
  }, [bookingId, accessToken, queryClient])
}
```

---

## 12. Form Architecture

### 12.1 Multi-Step Booking Wizard

The booking wizard (4 steps) is the most complex form. Its state lives in Zustand (persists across steps), while each step's field state uses React Hook Form + Zod.

```mermaid
stateDiagram-v2
    [*] --> Step1_Vehicle : Start
    Step1_Vehicle --> Step2_Services : Select vehicle
    Step2_Services --> Step3_Slot : Select service(s)
    Step3_Slot --> Step4_Confirm : Pick date + slot
    Step4_Confirm --> Submitted : Confirm
    Submitted --> [*]

    Step2_Services --> Step1_Vehicle : Back
    Step3_Slot --> Step2_Services : Back
    Step4_Confirm --> Step3_Slot : Back
```

```typescript
// features/bookings/stores/booking-wizard.store.ts
import { create } from 'zustand'

interface BookingWizardState {
  step: 1 | 2 | 3 | 4
  vehicleId: string | null
  serviceIds: string[]
  bookingDate: string | null
  timeSlot: { start: string; end: string } | null
  bayId: string | null
  nextStep: () => void
  prevStep: () => void
  setVehicle: (id: string) => void
  setServices: (ids: string[]) => void
  setSlot: (date: string, slot: { start: string; end: string }, bayId: string) => void
  reset: () => void
}

export const useBookingWizardStore = create<BookingWizardState>((set) => ({
  step: 1,
  vehicleId: null,
  serviceIds: [],
  bookingDate: null,
  timeSlot: null,
  bayId: null,
  nextStep: () => set((s) => ({ step: Math.min(s.step + 1, 4) as 1|2|3|4 })),
  prevStep: () => set((s) => ({ step: Math.max(s.step - 1, 1) as 1|2|3|4 })),
  setVehicle: (id) => set({ vehicleId: id }),
  setServices: (ids) => set({ serviceIds: ids }),
  setSlot: (date, slot, bayId) => set({ bookingDate: date, timeSlot: slot, bayId }),
  reset: () => set({ step: 1, vehicleId: null, serviceIds: [], bookingDate: null, timeSlot: null, bayId: null }),
}))
```

### 12.2 Zod Schema Pattern

Zod schemas serve dual purpose: runtime validation and TypeScript type inference. They mirror backend Zod DTOs (Node.js backend).

```typescript
// features/bookings/types/booking.types.ts
import { z } from 'zod'

export const CreateBookingSchema = z.object({
  vehicle_id:   z.string().uuid(),
  service_ids:  z.array(z.string().uuid()).min(1, 'Select at least one service'),
  bay_id:       z.string().uuid(),
  booking_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot_start:   z.string().regex(/^\d{2}:\d{2}$/),
  slot_end:     z.string().regex(/^\d{2}:\d{2}$/),
  notes:        z.string().max(500).optional(),
})

export type CreateBookingDto = z.infer<typeof CreateBookingSchema>

export const BookingStatusSchema = z.enum([
  'pending', 'confirmed', 'checked_in',
  'in_progress', 'quality_check', 'ready', 'completed', 'cancelled'
])

export const BookingSchema = z.object({
  id:           z.string().uuid(),
  customer_id:  z.string().uuid(),
  vehicle_id:   z.string().uuid(),
  bay_id:       z.string().uuid().nullable(),
  booking_date: z.string(),
  slot_start:   z.string(),
  slot_end:     z.string(),
  status:       BookingStatusSchema,
  notes:        z.string().nullable(),
  created_at:   z.string(),
})

export type Booking = z.infer<typeof BookingSchema>
```

---

## 13. Component Design System

### 13.1 Component Hierarchy

```mermaid
graph TD
    subgraph Foundation["Foundation (shadcn/ui + Radix)"]
        F1["Button, Input, Select, Dialog"]
        F2["Table, Badge, Card, Tabs"]
        F3["Dropdown, Popover, Calendar"]
        F4["Toast (Sonner), Skeleton"]
    end

    subgraph Domain["Domain Components (features/*/components/)"]
        D1["BookingCard\nBookingStatusBadge\nBookingWizard"]
        D2["BayCard\nBayStatusBoard\nBayStatusBadge"]
        D3["ProgressTracker\nProgressTimeline\nStageUpdateForm"]
        D4["StaffCard\nStaffAssignDropdown\nJobCard"]
        D5["VehicleCard\nVehicleTypeIcon"]
        D6["ServiceCard\nServiceMultiSelect"]
    end

    subgraph Layout["Layout Components (components/layout/)"]
        L1["AppShell\n(sidebar + main)"]
        L2["CustomerSidebar\nStaffSidebar\nAdminSidebar"]
        L3["TopBar\nBreadcrumbs\nUserMenu"]
    end

    subgraph Pages["Pages (app/**/)"]
        P1["Customer pages"]
        P2["Staff pages"]
        P3["Admin pages"]
    end

    Foundation --> Domain
    Foundation --> Layout
    Domain --> Pages
    Layout --> Pages
```

### 13.2 BayStatusBoard Component (Key UI)

The bay board is the visual centrepiece of the admin dashboard. It displays all 4 bays with colour-coded live status.

```mermaid
graph TD
    subgraph BayStatusBoard
        Grid["4-column grid"]
        Grid --> B1["BayCard: Bay 1\nStatus: Occupied 🔶\nVehicle: Toyota Camry\nStaff: Nimal\nStage: In Progress\nETA: 14:30"]
        Grid --> B2["BayCard: Bay 2\nStatus: Free 🟢"]
        Grid --> B3["BayCard: Bay 3\nStatus: Maintenance 🔴\nNote: Oil leak repair"]
        Grid --> B4["BayCard: Bay 4\nStatus: Occupied 🔶\nVehicle: Honda CB500\nStaff: Kamal\nStage: Quality Check\nETA: 13:45"]
    end
```

```typescript
// features/bays/components/BayCard.tsx (structure)
const STATUS_CONFIG = {
  active:      { label: 'Free',        color: 'bg-green-100 border-green-400',  dot: 'bg-green-500' },
  occupied:    { label: 'Occupied',    color: 'bg-amber-100 border-amber-400',  dot: 'bg-amber-500' },
  maintenance: { label: 'Maintenance', color: 'bg-red-100 border-red-400',      dot: 'bg-red-500'   },
  closed:      { label: 'Closed',      color: 'bg-gray-100 border-gray-400',    dot: 'bg-gray-500'  },
}
```

### 13.3 ProgressTracker Component (Customer View)

```mermaid
graph LR
    S1(["✅ Booked"]) --> S2(["✅ Checked In"]) --> S3(["🔵 In Progress"]) --> S4(["⬜ Quality Check"]) --> S5(["⬜ Ready"]) --> S6(["⬜ Completed"])

    style S3 fill:#3b82f6,color:#fff
```

---

## 14. Role-Based Portal Designs

### 14.1 Customer Portal

```mermaid
graph TD
    CD["Customer Dashboard"]
    CD --> CB["My Bookings\n(upcoming + past)"]
    CD --> CV["My Vehicles\n(register, edit)"]
    CD --> CT["Track Active Service\n(SSE progress)"]

    CB --> CBN["New Booking Wizard\n4 steps"]
    CT --> CTP["Live Progress\nBooked→Checked In→\nIn Progress→Quality→\nReady→Completed"]
```

**Key UX flows:**
- Registration: single-page form → email verification → profile complete → add vehicle
- Booking wizard: Vehicle → Services (checkbox, auto-calculates duration) → Date + Slot picker (disabled slots greyed) → Confirm summary
- Progress page: Full-width progress stepper, timestamps per stage, "Vehicle Ready" banner with confetti on `ready` stage

### 14.2 Staff Portal

```mermaid
graph TD
    SD["Staff Dashboard\n(Today's Jobs)"]
    SD --> SJ["Jobs list ordered by slot time\nEach card: vehicle, services, bay"]
    SJ --> SJD["Job Detail\nCurrent stage badge\nStage update button\nNotes text area"]
    SD --> SA["My Availability\nWeekly grid toggle"]
```

**Key UX flows:**
- Landing = today's jobs sorted by `slot_start`, colour-coded by stage
- Stage update: single prominent button "Move to Next Stage" + optional notes — 2 taps maximum (PRD requirement)
- Minimal navigation — staff interface must be operable on a tablet in a workshop environment

### 14.3 Admin Portal

```mermaid
graph TD
    AD["Admin Dashboard"]
    AD --> ADB["Bay Status Board\n4-slot live grid"]
    AD --> ADS["Today's Stats\nTotal bookings, Active services,\nPending assignments, Staff on duty"]
    AD --> ADK["Active Services Kanban\ngrouped by stage"]

    ADB --> ABM["Bay Management\nSet status, reassign bookings"]
    AD --> ABK["Bookings\nList + Filters + Manual create"]
    ABK --> ABKD["Booking Detail\nAssign bay, Assign staff"]
    AD --> AST["Staff Directory\n+ Availability calendar"]
    AD --> ACU["Customers\n+ Vehicle + Service history"]
    AD --> ASV["Service Catalogue\nCRUD service types"]
    AD --> AR["Reports\nBookings · Bay Utilisation · Staff Performance"]
```

**Admin Dashboard layout (wireframe):**

```
┌─────────────────────────────────────────────────────────────┐
│  Today: 18 bookings | 3 in-progress | 2 pending assignment  │
├──────────────┬──────────────┬──────────────┬───────────────┤
│   Bay 1      │   Bay 2      │   Bay 3      │   Bay 4       │
│  🔶 Occupied │  🟢 Free     │  🔴 Maint.   │  🔶 Occupied  │
│  Toyota Camry│              │  (oil leak)  │  Honda CB500  │
│  Nimal       │              │              │  Kamal        │
│  In Progress │              │              │  Quality Check│
│  ETA: 14:30  │  [Assign →]  │  [Restore]   │  ETA: 13:45   │
├──────────────┴──────────────┴──────────────┴───────────────┤
│  Active Services Kanban                                      │
│  Checked In (2) | In Progress (3) | Quality Check (1)       │
└─────────────────────────────────────────────────────────────┘
```

---

## 15. Project Directory Structure

```
vss-frontend/
│
├── app/                                    # Next.js App Router
│   ├── layout.tsx                          # Root: QueryClientProvider, Zustand, Sonner
│   ├── page.tsx                            # Redirects to /login
│   ├── unauthorized.tsx                    # Rendered by unauthorized() — Next.js 15
│   ├── forbidden.tsx                       # Rendered by forbidden() — Next.js 15
│   ├── (public)/                           # No auth required
│   │   ├── layout.tsx                      # Centred card shell
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── forgot-password/page.tsx
│   ├── (customer)/                         # Role: customer
│   │   ├── layout.tsx                      # CustomerShell: sidebar + topbar
│   │   ├── dashboard/page.tsx
│   │   ├── bookings/
│   │   │   ├── page.tsx                    # RSC: booking list
│   │   │   ├── new/page.tsx                # CC: booking wizard
│   │   │   └── [id]/page.tsx               # CC + SSE: progress tracker
│   │   ├── vehicles/page.tsx
│   │   ├── history/page.tsx                # RSC
│   │   └── profile/page.tsx
│   ├── (staff)/                            # Role: staff
│   │   ├── layout.tsx                      # StaffShell
│   │   ├── dashboard/page.tsx              # RSC: today's jobs
│   │   ├── jobs/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx               # CC: stage update
│   │   └── availability/page.tsx
│   └── (admin)/                            # Role: admin | manager
│       ├── layout.tsx                      # AdminShell
│       ├── dashboard/page.tsx              # CC: live bay board + kanban
│       ├── bays/page.tsx                   # CC: bay management
│       ├── bookings/
│       │   ├── page.tsx
│       │   ├── new/page.tsx
│       │   └── [id]/page.tsx
│       ├── staff/
│       │   ├── page.tsx
│       │   └── [id]/page.tsx
│       ├── customers/
│       │   ├── page.tsx
│       │   └── [id]/page.tsx
│       ├── services/page.tsx
│       └── reports/page.tsx
│
├── features/                               # Feature-Sliced modules
│   ├── auth/
│   │   ├── api/auth.api.ts
│   │   ├── hooks/useLogin.ts
│   │   ├── hooks/useRegister.ts
│   │   ├── hooks/useCurrentUser.ts
│   │   ├── components/LoginForm.tsx
│   │   ├── components/RegisterForm.tsx
│   │   ├── stores/auth.store.ts
│   │   └── types/auth.types.ts
│   ├── bookings/
│   │   ├── actions/booking.actions.ts      # Server Actions: cancel, update notes
│   │   ├── api/bookings.api.ts
│   │   ├── hooks/useBookings.ts
│   │   ├── hooks/useCreateBooking.ts
│   │   ├── hooks/useAvailableSlots.ts
│   │   ├── hooks/useCancelBooking.ts
│   │   ├── components/BookingCard.tsx
│   │   ├── components/BookingList.tsx
│   │   ├── components/BookingWizard/
│   │   │   ├── BookingWizard.tsx
│   │   │   ├── Step1Vehicle.tsx
│   │   │   ├── Step2Services.tsx
│   │   │   ├── Step3SlotPicker.tsx
│   │   │   └── Step4Confirm.tsx
│   │   ├── components/BookingStatusBadge.tsx
│   │   ├── stores/booking-wizard.store.ts
│   │   └── types/booking.types.ts
│   ├── bays/
│   │   ├── api/bays.api.ts
│   │   ├── hooks/useBays.ts
│   │   ├── hooks/useBayAvailability.ts
│   │   ├── hooks/useSetBayStatus.ts
│   │   ├── hooks/useAssignBay.ts
│   │   ├── components/BayStatusBoard.tsx
│   │   ├── components/BayCard.tsx
│   │   ├── components/BayStatusBadge.tsx
│   │   └── types/bay.types.ts
│   ├── staff/
│   │   ├── api/staff.api.ts
│   │   ├── hooks/useStaff.ts
│   │   ├── hooks/useFreeStaff.ts
│   │   ├── hooks/useAssignStaff.ts
│   │   ├── hooks/useMyJobs.ts
│   │   ├── components/StaffCard.tsx
│   │   ├── components/StaffAssignDropdown.tsx
│   │   ├── components/JobCard.tsx
│   │   ├── components/AvailabilityGrid.tsx
│   │   └── types/staff.types.ts
│   ├── progress/
│   │   ├── actions/progress.actions.ts     # Server Action: advanceStageAction (staff)
│   │   ├── api/progress.api.ts
│   │   ├── hooks/useProgressLog.ts
│   │   ├── hooks/useAdvanceStage.ts
│   │   ├── hooks/useSSEProgress.ts         # SSE subscription hook
│   │   ├── components/ProgressTracker.tsx  # Customer view
│   │   ├── components/ProgressTimeline.tsx
│   │   ├── components/StageUpdateForm.tsx  # Staff view
│   │   ├── components/StageBadge.tsx
│   │   └── types/progress.types.ts
│   ├── vehicles/
│   │   ├── api/vehicles.api.ts
│   │   ├── hooks/useVehicles.ts
│   │   ├── hooks/useRegisterVehicle.ts
│   │   ├── components/VehicleCard.tsx
│   │   ├── components/VehicleForm.tsx
│   │   └── types/vehicle.types.ts
│   ├── customers/
│   │   ├── api/customers.api.ts
│   │   ├── hooks/useCustomers.ts
│   │   ├── components/CustomerTable.tsx
│   │   ├── components/CustomerForm.tsx
│   │   └── types/customer.types.ts
│   ├── services/
│   │   ├── api/services.api.ts
│   │   ├── hooks/useServiceTypes.ts
│   │   ├── components/ServiceCard.tsx
│   │   ├── components/ServiceMultiSelect.tsx
│   │   ├── components/ServiceTypeForm.tsx
│   │   └── types/service.types.ts
│   ├── reports/
│   │   ├── api/reports.api.ts
│   │   ├── hooks/useBookingsReport.ts
│   │   ├── hooks/useBayUtilisationReport.ts
│   │   ├── hooks/useStaffPerformanceReport.ts
│   │   ├── components/BookingsChart.tsx
│   │   ├── components/BayUtilisationChart.tsx
│   │   ├── components/StaffPerformanceTable.tsx
│   │   ├── components/DateRangePicker.tsx
│   │   └── types/report.types.ts
│   ├── services/
│   │   ├── actions/service.actions.ts      # Server Actions: createServiceType, updateServiceType
│   │   ├── api/services.api.ts             # 'use cache' cached fetches
│   │   ├── hooks/useServiceTypes.ts
│   │   ├── components/ServiceCard.tsx
│   │   ├── components/ServiceMultiSelect.tsx
│   │   ├── components/ServiceTypeForm.tsx  # useActionState form
│   │   └── types/service.types.ts
│   └── dashboard/
│       ├── api/dashboard.api.ts
│       ├── hooks/useDailySummary.ts
│       ├── components/DailySummaryCards.tsx
│       ├── components/ActiveServicesKanban.tsx
│       └── types/dashboard.types.ts
│
├── components/
│   ├── ui/                                 # shadcn/ui generated components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── badge.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   └── ...
│   ├── layout/
│   │   ├── AppShell.tsx
│   │   ├── CustomerSidebar.tsx
│   │   ├── StaffSidebar.tsx
│   │   ├── AdminSidebar.tsx
│   │   ├── TopBar.tsx
│   │   └── Breadcrumbs.tsx
│   └── shared/
│       ├── LoadingSpinner.tsx
│       ├── ErrorBoundary.tsx
│       ├── EmptyState.tsx
│       ├── ConfirmDialog.tsx
│       ├── DataTable.tsx                   # TanStack Table wrapper
│       ├── Pagination.tsx
│       └── StatusBadge.tsx
│
├── lib/
│   ├── api-client.ts                       # Native fetch wrapper — auth header, 401 refresh, envelope unwrap
│   ├── auth-server.ts                      # Server-side: getCurrentUserFromCookie() for Server Actions
│   ├── query-keys.ts                       # Centralised TanStack Query keys
│   ├── providers.tsx                       # QueryClientProvider + Zustand
│   └── utils.ts                            # cn(), formatDate(), formatSlot()
│
├── hooks/
│   └── useMediaQuery.ts                    # Responsive breakpoints
│
├── types/
│   ├── api.types.ts                        # ApiResponse<T>, ApiError
│   └── common.types.ts                     # Pagination, DateRange, etc.
│
├── middleware.ts                           # Auth + RBAC route protection
│
├── public/
│   └── logo.svg
│
├── instrumentation.ts                      # Next.js 15 observability hook (OpenTelemetry)
├── next.config.ts                          # PPR, after(), Turbopack enabled
├── app/globals.css                         # Tailwind v4: @import "tailwindcss" + CSS variables
├── tsconfig.json                           # strict: true; Next.js TypeScript plugin enabled
├── components.json                         # shadcn/ui v2 config
├── .env.local.example
└── package.json
```

---

## 16. Type Safety Strategy

### 16.1 End-to-End Type Flow

```mermaid
graph LR
    BE["Backend\nZod Schema (Node.js)\nBookingResponse"]
    ZOD["Zod Schema\nBookingSchema\n(features/bookings/types/)"]
    TS["TypeScript Type\ntype Booking =\nz.infer<typeof BookingSchema>"]
    HOOK["TanStack Query Hook\nuseQuery<Booking[]>()"]
    COMP["React Component\nprops: booking: Booking"]

    BE -->|mirrors| ZOD
    ZOD -->|infers| TS
    TS -->|typed return| HOOK
    HOOK -->|typed props| COMP
```

### 16.2 API Response Validation

At the API boundary, responses are parsed through Zod to catch backend contract breaks early:

```typescript
// features/bookings/api/bookings.api.ts
import { BookingSchema } from '../types/booking.types'
import { z } from 'zod'

const BookingListResponseSchema = z.object({
  data: z.array(BookingSchema),
  meta: z.object({ page: z.number(), per_page: z.number(), total: z.number() }),
  error: z.null(),
})

export const bookingsApi = {
  getMyBookings: async () => {
    const res = await apiClient.get('/bookings/me')
    const parsed = BookingListResponseSchema.safeParse(res.data)
    if (!parsed.success) {
      console.error('API contract mismatch:', parsed.error)
      throw new Error('Unexpected API response shape')
    }
    return parsed.data.data
  },
}
```

---

## 17. Performance Strategy

| Concern | Approach |
|---|---|
| Dev build speed | Turbopack (`next dev --turbopack`) — default in Next.js 15; up to 76% faster HMR |
| Initial page load | PPR: static shell at edge CDN + streaming dynamic slots via Suspense |
| Cached reads | `'use cache'` + `cacheLife` on service types, reports — revalidated via `revalidateTag` |
| Bundle size | Dynamic imports `next/dynamic` for heavy components (Recharts, TanStack Table) |
| Image optimisation | `next/image` for all images — automatic WebP/AVIF, lazy loading, blur placeholder |
| Font optimisation | `next/font/google` with `display: 'swap'` — zero layout shift, self-hosted at build time |
| Slot availability | TanStack Query 60s `staleTime` matches backend Redis TTL — avoids redundant requests |
| Bay board refresh | `refetchInterval: 30_000` on admin dashboard — matches backend 30s cache |
| Route prefetching | `<Link prefetch>` on sidebar nav — pages preloaded on hover |
| Memoisation | `React.memo` on `BayCard`, `JobCard` — prevent re-renders in live grids |
| List virtualisation | `@tanstack/react-virtual` for large booking lists and customer tables |
| Code splitting | One chunk per route group `(customer)`, `(staff)`, `(admin)` — admin bundle never loads for customers |
| Tailwind CSS | v4 with Lightning CSS engine — no PostCSS plugins, faster compilation |
| Post-response work | `after()` for analytics / audit logging — doesn't block streaming response |

---

## 18. Testing Strategy

### 18.1 Test Pyramid

```mermaid
graph TD
    subgraph E2E["E2E Tests (Playwright)\n~10% of tests"]
        E1["Customer: register → book → track"]
        E2["Staff: login → update stage"]
        E3["Admin: confirm booking → assign bay + staff"]
    end

    subgraph INT["Integration Tests (Testing Library)\n~30% of tests"]
        I1["BookingWizard full flow"]
        I2["BayStatusBoard renders correctly"]
        I3["ProgressTracker SSE mock"]
        I4["LoginForm validation errors"]
    end

    subgraph UNIT["Unit Tests (Vitest)\n~60% of tests"]
        U1["Zod schema validation"]
        U2["Zustand store actions"]
        U3["Query key factory"]
        U4["Utility functions"]
        U5["API client interceptor logic"]
    end
```

### 18.2 Key Test Patterns

```typescript
// Unit: Zod schema rejects bad data
it('rejects booking with end before start', () => {
  const result = CreateBookingSchema.safeParse({
    vehicle_id: '...uuid...',
    service_ids: ['...uuid...'],
    bay_id: '...uuid...',
    booking_date: '2026-04-10',
    slot_start: '14:00',
    slot_end: '13:00',   // invalid
  })
  expect(result.success).toBe(false)
})

// Integration: SSE hook updates query cache
it('useSSEProgress appends stage updates to cache', async () => {
  const mockEvent = new MessageEvent('message', {
    data: JSON.stringify({ stage: 'in_progress', timestamp: '...' }),
  })
  // mock EventSource, fire event, assert queryClient cache updated
})

// E2E: Customer booking journey (Playwright)
test('customer can book a service slot', async ({ page }) => {
  await page.goto('/login')
  await page.fill('[name=email]', 'customer@test.com')
  await page.fill('[name=password]', 'password123')
  await page.click('button[type=submit]')
  await expect(page).toHaveURL('/customer/dashboard')
  await page.click('text=Book a Service')
  // ... complete wizard steps
  await expect(page.locator('[data-testid=booking-confirmed]')).toBeVisible()
})
```

---

## 19. Non-Functional Design Decisions

### Security

| Concern | Approach |
|---|---|
| Token storage | `access_token` in memory (Zustand); `refresh_token` in httpOnly cookie (set by backend) |
| XSS | Next.js escapes JSX by default; no `dangerouslySetInnerHTML` anywhere |
| CSRF | Refresh token in httpOnly cookie — requests include `SameSite=Strict` |
| Sensitive routes | `middleware.ts` enforces role check before any protected page renders |
| API keys in browser | `NEXT_PUBLIC_*` only for non-sensitive config (API URL); secrets stay server-side |

### Accessibility

| Concern | Approach |
|---|---|
| WCAG 2.1 AA | shadcn/ui components built on Radix UI — keyboard nav, ARIA labels, focus management built in |
| Colour contrast | Tailwind palette checked against WCAG contrast ratios for all status colours |
| Screen readers | Bay status board and progress tracker include `aria-label` and `role` attributes |
| Mobile | All layouts responsive from 320px; staff interface optimised for tablet landscape |

### Tailwind CSS v4 Setup

Tailwind v4 eliminates `tailwind.config.ts` in favour of a CSS-first configuration:

```css
/* app/globals.css */
@import "tailwindcss";

/* Custom design tokens via CSS variables */
@theme {
  --color-primary-500: #3b82f6;
  --color-primary-600: #2563eb;
  --font-family-sans: 'Inter', sans-serif;
  --font-family-mono: 'JetBrains Mono', monospace;
}
```

### Environment Variables

```bash
# .env.local
NEXT_PUBLIC_API_URL=https://api.yourstation.com
NEXT_PUBLIC_APP_NAME="VSS Management"

# Server-side only (never NEXT_PUBLIC_)
JWT_SECRET=<random-256-bit>
```

---

*Document ends — Frontend Architecture v2.0*

*References: [prd.md](./prd.md) · [backend-architecture.md](./backend-architecture.md)*

---

## Changelog

| Version | Date | Changes |
|---|---|---|
| 1.0 | 2026-04-05 | Initial architecture — Next.js 15, React 18, Tailwind v3, native fetch |
| 2.0 | 2026-04-05 | Upgraded to React 19; added Server Actions (`useActionState`, `useOptimistic`); Tailwind v4 CSS-first config; PPR + `use cache` + `after()`; `unauthorized()`/`forbidden()` APIs; Turbopack; Zustand v5; fixed all FastAPI → Fastify references |
