# FE-01 — Project Foundation & Routing Infrastructure

| Field | Detail |
|-------|--------|
| Epic ID | FE-01 |
| Title | Project Foundation & Routing Infrastructure |
| Priority | Critical — must be completed first |
| Depends On | None |
| Blocks | All other frontend epics |
| Estimated Effort | Large |

---

## Summary

Establish the complete Next.js 15 application skeleton: project setup, Tailwind CSS v4 configuration, shadcn/ui initialisation, root layout with global providers, App Router route groups for the three role portals, `middleware.ts` RBAC route guard, and all shared infrastructure files. Nothing else can be built without this foundation.

---

## Business Value

Every customer, staff, and admin journey is built on top of this infrastructure. Getting it right from the start means:
- Role portals are completely isolated — a customer's browser never loads admin code or vice versa
- Auth enforcement happens at the edge via `middleware.ts` — zero business logic needed inside page components to "check if logged in"
- Design tokens and font loading are configured once and available everywhere

---

## Scope

### In Scope

**Project Initialisation**
- `npx create-next-app@latest` with App Router, TypeScript strict mode, Tailwind CSS v4, ESLint, `src/` directory disabled (root-level `app/`)
- Turbopack enabled as default dev bundler (`next dev --turbopack`)
- `next.config.ts` configured: PPR enabled, `after()` enabled, TypeScript plugin
- `tsconfig.json`: strict mode, path aliases `@/*` → root, no `any` lint rule

**Tailwind CSS v4 + Design System**
- `app/globals.css` with `@import "tailwindcss"` and `@theme {}` block importing all design tokens from [design-system.md](../design-system.md)
- CSS custom properties for all colour, typography, spacing, radius, and shadow tokens
- Dark mode configured via `[data-theme="dark"]` selector

**shadcn/ui Initialisation**
- `npx shadcn@latest init` with React 19-compatible configuration (`components.json` v2)
- Install core primitives: `button`, `input`, `card`, `badge`, `dialog`, `select`, `table`, `tabs`, `dropdown-menu`, `popover`, `calendar`, `skeleton`, `separator`, `tooltip`
- All components placed in `components/ui/`

**Google Fonts**
- `next/font/google` for Plus Jakarta Sans (display) and Inter (body) in `app/layout.tsx`
- JetBrains Mono via CSS `@import` for mono usage in timestamps/IDs

**Root Layout & Global Providers**
- `app/layout.tsx` — root HTML shell; applies font CSS variables, Sonner `<Toaster />`, QueryClientProvider, Zustand hydration guard
- `lib/providers.tsx` — `QueryClientProvider` + any future global providers
- `app/page.tsx` — redirects to `/login`
- `app/unauthorized.tsx` and `app/forbidden.tsx` — Next.js 15 error pages for `unauthorized()` / `forbidden()` Server Actions

**Route Groups (empty scaffolds)**
- `app/(public)/layout.tsx` — centred card shell (no sidebar)
- `app/(customer)/layout.tsx` — customer sidebar + topbar shell
- `app/(staff)/layout.tsx` — staff sidebar + topbar shell
- `app/(admin)/layout.tsx` — admin sidebar + topbar shell
- Each layout: placeholder `<Sidebar />`, `<TopBar />`, and `{children}` slot

**Middleware — RBAC Route Guard**
- `middleware.ts` at project root
- Reads `access_token` from cookies; decodes JWT; checks `role` against `ROLE_ROUTES` map
- Redirects unauthenticated requests to `/login`
- Redirects wrong-role requests to their own portal dashboard
- `config.matcher` excludes `_next/static`, `_next/image`, `favicon.ico`

**Environment Configuration**
- `.env.local.example` with `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_NAME`
- `lib/env.ts` — typed env access (no `process.env` scattered in code)

**Layout Shell Components (skeletons)**
- `components/layout/AppShell.tsx`
- `components/layout/CustomerSidebar.tsx`
- `components/layout/StaffSidebar.tsx`
- `components/layout/AdminSidebar.tsx`
- `components/layout/TopBar.tsx`
- `components/layout/Breadcrumbs.tsx`

### Out of Scope

- Business feature pages (those belong in FE-02 onwards)
- API client implementation (FE-03)
- Any page content beyond layout shells

---

## User Stories

**FE-01-S1:** As a developer, I can run `npm run dev` and see the app running with Turbopack HMR in under 3 seconds, so I can iterate quickly.

**FE-01-S2:** As a developer, I can navigate to `/login`, `/customer/dashboard`, `/staff/dashboard`, and `/admin/dashboard` and see the correct layout shell (centred card, customer sidebar, staff sidebar, admin sidebar respectively), so all portals are structurally in place before feature work begins.

**FE-01-S3:** As a developer, when I navigate to `/admin/dashboard` without a valid JWT cookie, the middleware redirects me to `/login` — with no page component code needed to handle this.

**FE-01-S4:** As a developer, I can use any design token (colour, spacing, font) via Tailwind utility classes or CSS custom properties anywhere in the app, so the design system is immediately usable.

**FE-01-S5:** As a developer, TypeScript errors appear in the IDE for any import path that doesn't match the configured aliases, so misconfigured imports fail fast.

**FE-01-S6:** As a user who has been served `unauthorized()` or `forbidden()` from a Server Action, I see a styled, branded page — not a blank white screen.

---

## Acceptance Criteria

- [ ] `npm run dev` starts with Turbopack; hot reload works on `globals.css` changes
- [ ] `npm run build` completes with zero TypeScript errors and zero ESLint warnings
- [ ] `app/globals.css` imports all colour, spacing, radius, and shadow tokens from the design system as CSS custom properties
- [ ] `GET /` redirects to `/login` (verified in the browser and in a Playwright test)
- [ ] Navigating to `/customer/dashboard` without a cookie redirects to `/login`
- [ ] Navigating to `/admin/dashboard` with a `customer` role JWT redirects to `/customer/dashboard`
- [ ] All four route group layouts render their respective sidebar/shell without console errors
- [ ] `app/unauthorized.tsx` and `app/forbidden.tsx` pages render with the brand stylesheet applied
- [ ] shadcn/ui `Button` renders correctly with the primary brand colour (`primary-600`) when using `variant="default"`
- [ ] Plus Jakarta Sans loads as the display font (verified via browser DevTools network tab — no FOIT)
- [ ] `.env.local.example` documents all required variables; app startup fails with a clear error if `NEXT_PUBLIC_API_URL` is missing
- [ ] Path alias `@/lib/env` resolves correctly; no raw `process.env` calls outside `lib/env.ts`

---

## Technical Notes

- `next.config.ts` PPR configuration: `experimental: { ppr: true, after: true }`
- Turbopack is enabled by default in Next.js 15 for `next dev`; no extra config needed
- Tailwind v4 does NOT use `tailwind.config.ts` — all configuration lives in `globals.css` via `@theme {}`
- `middleware.ts` must run on the edge runtime; no Node.js APIs inside it; `jwtDecode` (from `jwt-decode` package) is edge-compatible
- Cookie name convention: `access_token` (set by the backend `@fastify/cookie`)
- The sidebar components in this epic are structural shells only — navigation items, active state, and icons are added in each portal's feature epic

---

## Definition of Done

- All acceptance criteria checked
- PR reviewed and merged
- Second developer runs `npm install && npm run dev` on a clean clone — app starts without additional steps
- Playwright smoke test: `GET /` → redirected to `/login` → page renders without errors
