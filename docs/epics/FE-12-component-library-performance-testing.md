# FE-12 — Component Library, Performance & Testing

| Field | Detail |
|-------|--------|
| Epic ID | FE-12 |
| Title | Component Library, Performance & Testing |
| Priority | Medium |
| Depends On | FE-01 |
| Blocks | None (parallel with feature epics) |
| Estimated Effort | Large |

---

## Summary

Build and maintain the shared component library — the set of reusable UI primitives that every feature epic consumes — and enforce the performance optimisations defined in the architecture. This epic also establishes the test infrastructure (Vitest unit setup, Playwright E2E setup) and ensures the application meets non-functional requirements: accessibility, performance budgets, and code quality gates.

---

## Business Value

- Shared components prevent each feature team from re-implementing the same `DataTable`, `Pagination`, or `ErrorBoundary` — eliminating inconsistency and wasted effort
- Performance budgets and Next.js optimisations (PPR, `next/image`, `next/font`) directly affect customer satisfaction scores — slow pages lose bookings
- Accessible components (WCAG 2.1 AA) are both a legal requirement and a competitive differentiator for a service platform used by a diverse customer base
- A solid test foundation catches regressions early — critical as the team scales

---

## Scope

### In Scope

**Shared Components — `components/shared/`**

| Component | Purpose |
|-----------|---------|
| `DataTable.tsx` | TanStack Table v8 wrapper: column definitions, sort, pagination, loading skeleton, empty state |
| `Pagination.tsx` | Controlled pagination with page count, prev/next, page size selector |
| `ErrorBoundary.tsx` | React Error Boundary; shows a branded error card with "Retry" button |
| `EmptyState.tsx` | Illustration + heading + sub-text + optional CTA button; used for empty lists |
| `ConfirmDialog.tsx` | shadcn `AlertDialog` wrapper: title, description, confirm + cancel buttons; accepts async `onConfirm` |
| `LoadingSpinner.tsx` | Centred animated spinner with optional label |
| `StatusBadge.tsx` | Generic status → colour + label mapping; wraps `BookingStatusBadge`, `BayStatusBadge` |
| `DateRangePicker.tsx` | Two-calendar date range picker (shared between reports and booking filters) |
| `SearchInput.tsx` | Debounced search input (300ms) with clear button and loading indicator |
| `InlineAlert.tsx` | Dismissible `info | warning | error | success` alert banner |

**Layout Shell Components — `components/layout/`** (fleshed out from FE-01 scaffolds)
- `CustomerSidebar.tsx` — nav items: Dashboard, My Bookings, My Vehicles, Service History, Profile; active route highlighting
- `StaffSidebar.tsx` — nav items: Dashboard, My Jobs, My Availability
- `AdminSidebar.tsx` — nav items: Dashboard, Bays, Bookings, Staff, Customers, Services, Reports
- `TopBar.tsx` — title, user avatar menu (Profile, Logout), notification badge count from Zustand
- `Breadcrumbs.tsx` — auto-generated from URL segments; formatted for readability

**Performance Optimisations**

| Optimisation | Implementation |
|-------------|----------------|
| Partial Prerendering | All admin and customer dashboard pages wrapped with PPR (`experimental.ppr: true`) |
| `next/image` | All images (vehicle type icons, illustrations, logo) replaced with `<Image>` component |
| `next/font` | Plus Jakarta Sans and Inter loaded via `next/font/google` in `app/layout.tsx`; no FOIT |
| Dynamic imports | Recharts, TanStack Table, and heavy form components loaded with `next/dynamic` |
| Route code splitting | Route groups ensure `(admin)`, `(staff)`, `(customer)` JS bundles are fully separate |
| `React.memo` | `BayCard`, `JobCard`, `StaffCard`, `CustomerTable` rows memoised to prevent re-renders in live grids |
| List virtualisation | `@tanstack/react-virtual` applied to booking list and customer table when row count > 100 |
| `staleTime` defaults | 60s globally; per-query overrides for availability (60s), bay board (30s), service types (600s) |

**Test Infrastructure**

*Vitest (unit + integration)*
- `vitest.config.ts` with `jsdom` environment, `@testing-library/react` setup, global mocks for `next/navigation` and `next/headers`
- Test utilities: `renderWithProviders(component)` — wraps in `QueryClientProvider` + Zustand hydration
- Mock factory: `createMockBooking()`, `createMockBay()`, `createMockUser()` — consistent test fixtures
- Coverage threshold: 80% for `features/*/hooks/`, `features/*/actions/`, `lib/`

*Playwright (E2E)*
- `playwright.config.ts` with Chrome, Firefox (smoke tests only), and mobile viewport (iPhone 14)
- Base URL from `PLAYWRIGHT_BASE_URL` env var
- Authentication fixture: `test.use({ storageState: 'playwright/.auth/customer.json' })` — pre-authenticated sessions
- Key E2E scenarios defined across all epics (see per-epic Definitions of Done)
- CI: E2E tests run on merge to `main` only (not on every PR — too slow)

**Accessibility**
- `axe-core` integrated into Vitest component tests via `@axe-core/react`
- All shadcn/ui components use Radix UI ARIA primitives — no manual `aria-*` needed for standard interactions
- Custom ARIA: `BayStatusBoard` grid with `role="grid"`, `ProgressTracker` steps with `aria-current="step"`
- Keyboard navigation tested for: modal open/close, dropdown select, form tab order, booking wizard step navigation

**Quality Gates (CI)**
- `npm run lint` — ESLint must pass with zero warnings
- `npm run type-check` — TypeScript strict mode with zero errors
- `npm test` — Vitest unit + integration tests must pass; 80% coverage on key paths
- `npm run build` — Next.js production build must succeed with zero warnings
- Bundle size check: `@next/bundle-analyzer` configured; admin JS chunk must not exceed 250KB gzipped

### Out of Scope

- Storybook (considered; deferred — Storybook v8 adds significant setup overhead for v1.0 timeline)
- Visual regression testing (future — add Chromatic when design stabilises)
- Performance monitoring in production (separate observability epic)
- Design system documentation site (future)

---

## User Stories

**FE-12-S1:** As a developer, I can import `DataTable` from `@/components/shared/DataTable` and pass column definitions and data to get a fully featured, sorted, paginated table — without writing any TanStack Table boilerplate per-feature.

**FE-12-S2:** As a developer, I can call `renderWithProviders(<MyComponent />)` in any test and it automatically has a fresh QueryClient and Zustand store, so I never write Provider boilerplate in tests.

**FE-12-S3:** As a developer, the CI pipeline catches TypeScript errors, lint violations, and test failures before any code is merged to main, so the main branch is always in a deployable state.

**FE-12-S4:** As a user, images on all pages load with the correct dimensions (no layout shift) and are served as WebP, so page loads are fast and stable.

**FE-12-S5:** As a customer, the booking detail page (including progress tracker) loads its static shell immediately from the edge CDN, so I see content within 200ms even on a slow mobile connection.

**FE-12-S6:** As a user with a screen reader, all interactive elements are announced correctly (button labels, form errors, dialog titles, status badges), so the application is fully accessible.

**FE-12-S7:** As a developer, when a component throws an uncaught error in production, users see a branded error card with a "Retry" option instead of a blank page, so the experience degrades gracefully.

---

## Acceptance Criteria

**Shared Components**
- [ ] `DataTable` renders with sort indicators, pagination controls, loading skeleton (10 skeleton rows), and an `EmptyState` when data is an empty array
- [ ] `ConfirmDialog` calls `onConfirm` async handler and shows a loading spinner on the confirm button while awaiting; closes automatically on resolution
- [ ] `SearchInput` fires the `onChange` callback after a 300ms debounce; shows a loading spinner when `isLoading: true` prop is passed; has a clear `×` button
- [ ] `ErrorBoundary` catches errors in children, shows the branded error card with the error message, and calls `onReset` when "Retry" is clicked

**Performance**
- [ ] `npm run build` output shows zero "Large Page Data" warnings for all routes
- [ ] Admin JS bundle (route group `(admin)`) is under 250KB gzipped (verified with `@next/bundle-analyzer`)
- [ ] All `<img>` tags replaced with `next/image`; Lighthouse reports CLS = 0 on all tested pages
- [ ] Plus Jakarta Sans and Inter load from the Next.js font system; no external font request in production (self-hosted)
- [ ] `BayCard` and `JobCard` wrapped with `React.memo`; adding 50 items to the bay board does not cause all cards to re-render (verified with React DevTools)

**Testing Infrastructure**
- [ ] `npm test` runs all Vitest tests in under 30 seconds on a developer machine
- [ ] `renderWithProviders` utility available in `tests/utils.tsx`; used in at least 10 component tests
- [ ] Mock factories `createMockBooking()`, `createMockBay()`, `createMockUser()` available in `tests/factories.ts`
- [ ] Vitest coverage report shows ≥80% line coverage on `lib/api-client.ts`, `lib/query-keys.ts`, and all `features/*/hooks/`
- [ ] Playwright `authentication.setup.ts` creates `.auth/customer.json`, `.auth/staff.json`, `.auth/admin.json` storage states for re-use across E2E tests

**Accessibility**
- [ ] `axe-core` reports zero critical or serious violations on: Login page, Customer Dashboard, Staff Dashboard, Admin Dashboard, BayStatusBoard
- [ ] `ProgressTracker` step elements have `aria-current="step"` on the active step
- [ ] `BayStatusBoard` has `role="grid"` with `aria-label="Bay Status Board"`; each bay card has `aria-label="Bay {N}: {status}"`
- [ ] All `Dialog` and `AlertDialog` components trap focus correctly (Radix UI handles this — verified with keyboard test)
- [ ] Colour contrast: all text passes WCAG AA (4.5:1 for normal text, 3:1 for large text) — verified with axe-core

**CI Gates**
- [ ] GitHub Actions workflow runs: lint → type-check → test → build on every PR
- [ ] E2E tests run in CI on merge to `main`; failures block deployment
- [ ] All CI steps complete in under 5 minutes for a typical PR

---

## Technical Notes

- `DataTable` accepts `columns: ColumnDef<T>[]` and `data: T[]`; pagination is controlled via props (`page`, `perPage`, `totalRows`, `onPageChange`) — not internal state — so it integrates with URL-synced filters
- `renderWithProviders` creates a fresh `QueryClient` per test call (not a shared singleton) — prevents test pollution
- `React.memo` wrapping: use `memo(BayCard, (prev, next) => prev.bay.status === next.bay.status && prev.bay.updatedAt === next.bay.updatedAt)` — custom comparator to avoid deep equality cost
- `@tanstack/react-virtual` is applied as a hook (`useVirtualizer`) inside the table body when row count exceeds 100 — below that threshold, virtualisation adds overhead with no benefit
- Playwright auth fixture: `test.use({ storageState })` sets the browser's localStorage and cookies from a pre-saved state created by `authentication.setup.ts` which logs in via the UI once per test run

---

## Definition of Done

- All acceptance criteria checked
- `DataTable`, `ConfirmDialog`, `SearchInput`, `ErrorBoundary`, `EmptyState` have ≥90% unit test coverage
- Lighthouse CI score: Performance ≥ 85, Accessibility ≥ 95 on Customer Dashboard (desktop)
- Bundle analysis screenshot committed to the PR as a build artefact
- All Playwright E2E critical paths passing in CI (login flows, booking wizard, stage update, bay management)
