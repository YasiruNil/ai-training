# FE-11 — Admin Portal: Service Catalogue & Reports

| Field | Detail |
|-------|--------|
| Epic ID | FE-11 |
| Title | Admin Portal — Service Catalogue & Reports |
| Priority | Medium |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | None |
| Estimated Effort | Medium |

---

## Summary

Build the service catalogue management screens (CRUD for service types using Server Actions) and the reports and analytics page with Recharts visualisations (bookings trend, bay utilisation, staff performance). The catalogue is a low-frequency admin task; the reports page is reviewed weekly or monthly by the station manager.

---

## Business Value

- Admin-managed service catalogue means adding new services or adjusting prices/durations requires no developer involvement
- Deactivating obsolete service types (without deleting them) preserves historical booking data — critical for accurate reporting
- Booking trend reports help the manager identify peak periods and adjust staffing proactively
- Bay utilisation report shows progress against the >80% utilisation KPI and highlights underperforming bays
- Staff performance report provides objective data for team reviews — replacing manual spreadsheet tracking

---

## Scope

### In Scope

**Pages**
- `app/(admin)/services/page.tsx` — service catalogue: list + create + edit (Server Actions + `useActionState`)
- `app/(admin)/reports/page.tsx` — reports dashboard: date range selector + 3 charts (RSC shell + Client charts)

**Feature Module — `features/services/`**
- `api/services.api.ts` — `listAllServiceTypes()` (including inactive), `getServiceType(id)`, `createServiceType(dto)`, `updateServiceType(id, dto)`, `toggleServiceType(id, activate)`
- `hooks/useServiceTypes.ts` — TanStack Query: all service types (admin view, includes inactive)
- `actions/service.actions.ts` — `createServiceTypeAction`, `updateServiceTypeAction`, `toggleServiceTypeAction` (Server Actions with `useActionState`)
- `components/ServiceTypeTable.tsx` — TanStack Table: name, duration, price, vehicle types, status, actions
- `components/ServiceTypeForm.tsx` — `useActionState` form: name, description, duration (min), base price, applicable vehicle types (checkboxes), active toggle
- `components/ServiceCard.tsx` — compact card showing service info (shared with customer portal)
- `types/service.types.ts` — `ServiceTypeSchema`, `CreateServiceTypeSchema`, inferred types

**Feature Module — `features/reports/`**
- `api/reports.api.ts` — `getBookingsReport(from, to, groupBy)`, `getBayUtilisationReport(from, to, bayId?)`, `getStaffPerformanceReport(from, to, staffId?)`
- `hooks/useBookingsReport.ts`, `hooks/useBayUtilisationReport.ts`, `hooks/useStaffPerformanceReport.ts` — TanStack Query; no `staleTime` (reports are always fresh on demand)
- `components/DateRangePicker.tsx` — dual calendar picker (from, to); presets: Today, Last 7 Days, Last 30 Days, This Month
- `components/BookingsChart.tsx` — Recharts `BarChart`: x-axis = date, y-axis = booking count; grouped by day or week toggle
- `components/BayUtilisationChart.tsx` — Recharts `LineChart` or `BarChart`: x-axis = date, y-axis = utilisation % per bay; 4 colour-coded series (one per bay); 80% target line dashed
- `components/StaffPerformanceTable.tsx` — TanStack Table: staff name, jobs completed, average duration; sortable columns; optional staff filter dropdown

**Service Catalogue Page Layout**
```
┌─────────────────────────────────────────────────┐
│  Service Catalogue           [+ New Service]    │
├──────┬────────────┬──────┬──────┬──────┬────────┤
│ Name │ Duration   │ Price│ Types│Status│ Actions│
├──────┼────────────┼──────┼──────┼──────┼────────┤
│ Oil  │ 60 min     │ LKR  │ C,V,M│  ✅  │ Edit/  │
│Change│            │ 3500 │      │      │Deact.  │
│ Tyre │ 30 min     │ LKR  │ C,V  │  ✅  │        │
│ Brake│ 45 min     │ LKR  │ C,V,M│  ❌  │ Activ. │
└──────┴────────────┴──────┴──────┴──────┴────────┘
```

**Reports Page Layout**
```
┌─────────────────────────────────────────────────┐
│  Reports    [Date Range: Apr 1 – Apr 30]        │
│             [Presets: 7D | 30D | Month]         │
├─────────────────────────────────────────────────┤
│  BOOKINGS TREND          [Day | Week] toggle    │
│  [BarChart]                                     │
├─────────────────────────────────────────────────┤
│  BAY UTILISATION         [All Bays | Bay 1 ▼]  │
│  [LineChart — 4 coloured series, 80% target]    │
├─────────────────────────────────────────────────┤
│  STAFF PERFORMANCE       [All Staff | Name ▼]   │
│  [Sortable Table]                               │
└─────────────────────────────────────────────────┘
```

### Out of Scope

- Report export to CSV or PDF (future)
- Revenue / financial reporting (payment out of scope per PRD)
- Scheduled report email delivery (future)
- Custom report builder (future)
- Recharts tooltip click-through to individual bookings (future)

---

## User Stories

**FE-11-S1:** As an admin, I can see all service types (active and inactive) in a table so I have a complete view of the service catalogue.

**FE-11-S2:** As an admin, I can create a new service type by filling in a form (name, description, duration, price, applicable vehicle types) so the station can offer new services without developer involvement.

**FE-11-S3:** As an admin, I see inline validation errors on the service type form (e.g. "Duration must be at least 15 minutes") before submitting, so I can correct mistakes instantly.

**FE-11-S4:** As an admin, I can edit an existing service type's duration, price, or description so records stay accurate.

**FE-11-S5:** As an admin, I can deactivate a service type so it no longer appears in the booking wizard, without losing the historical data of past bookings that included it.

**FE-11-S6:** As an admin, I can reactivate a deactivated service type if the station resumes offering it.

**FE-11-S7:** As an admin or manager, I can view a bookings trend chart for any custom date range (up to 12 months) grouped by day or week, so I can identify peaks and troughs in demand.

**FE-11-S8:** As an admin or manager, I can view bay utilisation for each of the 4 bays over a date range as a line chart, with an 80% target reference line, so I can see which bays are underperforming.

**FE-11-S9:** As an admin or manager, I can view a staff performance table showing jobs completed and average service duration per technician so I have objective data for team reviews.

**FE-11-S10:** As an admin or manager, I can filter the staff performance report to a specific team member so I can review individual performance history.

---

## Acceptance Criteria

- [ ] Service catalogue table shows all service types (including inactive); active ones have a green status badge, inactive have a grey one
- [ ] "New Service" button opens a slide-over panel (or inline expand row) with `ServiceTypeForm`
- [ ] `ServiceTypeForm` uses `useActionState` with `createServiceTypeAction`; field errors displayed inline (`aria-describedby`)
- [ ] `ServiceTypeForm` validation: name ≥ 2 chars, unique; `estimatedDurationMins` ≥ 15; `basePrice` ≥ 0; at least one `applicableVehicleType` checked
- [ ] Duplicate service name shows a field-level error: "A service with this name already exists"
- [ ] "Edit" action opens the same form pre-filled with the service's current values; submitting calls `updateServiceTypeAction`
- [ ] "Deactivate" button triggers `toggleServiceTypeAction(id, false)`; row status badge flips to inactive; `serviceTypes:active` cache is invalidated
- [ ] "Activate" button (shown on inactive rows) triggers `toggleServiceTypeAction(id, true)`; badge flips back to active
- [ ] Reports page `DateRangePicker` defaults to "Last 30 Days"; selecting a preset updates `?from=` and `?to=` URL params
- [ ] `BookingsChart` renders a `BarChart` with one bar per day (or week); hovering a bar shows a Recharts tooltip with the exact count and date
- [ ] Bookings chart group-by toggle (Day | Week) switches between groupBy values and re-fetches the report
- [ ] `BayUtilisationChart` renders 4 colour-coded lines (one per bay) with a dashed `80%` reference line (`ReferenceLine` in Recharts); matching design system bay colours
- [ ] Bay utilisation filter dropdown ("All Bays | Bay 1 | Bay 2 | Bay 3 | Bay 4") filters the chart to a single bay when selected
- [ ] `StaffPerformanceTable` columns: Name, Jobs Completed, Avg Duration (min); sortable; staff filter dropdown narrows to a single staff member
- [ ] All report charts render in a loading skeleton state while data is fetching; show "No data for this period" empty state when query returns empty array
- [ ] Date range longer than 365 days shows a validation error "Maximum date range is 12 months"
- [ ] All service catalogue CRUD actions restricted to `admin` role; reports restricted to `admin` and `manager`

---

## Technical Notes

- `ServiceTypeForm` uses React 19's `useActionState` + `useFormStatus` — no React Hook Form needed for this simple, low-frequency form
- `toggleServiceTypeAction` calls `revalidateTag('service-types')` and `revalidateTag('service-types-active')` after toggle — ensures both the admin list and the customer-facing wizard reflect the change
- Recharts components are Client Components (they use browser APIs); the reports page RSC shell wraps each chart in `next/dynamic` with `ssr: false` to avoid SSR issues:
  ```tsx
  const BookingsChart = dynamic(() => import('@/features/reports/components/BookingsChart'), { ssr: false })
  ```
- `DateRangePicker` uses Radix UI `Popover` + shadcn `Calendar`; the two-calendar layout (from, to) is a custom composition
- Report queries have no `staleTime` — they are user-initiated, date-specific queries that must always be fresh

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `ServiceTypeForm` — renders, validates, submits with `useActionState`
- Unit tests: `createServiceTypeAction` — happy path, duplicate name error, validation error
- Unit tests: `useBookingsReport` — returns data for date range, handles empty response
- Integration test: create service type → deactivate → verify not in customer-facing list → reactivate
- Playwright E2E: admin creates service type → views it in catalogue → deactivates it → confirms not visible in booking wizard
- Visual test: `BayUtilisationChart` renders with all 4 series and the 80% reference line at the correct position
