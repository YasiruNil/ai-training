# BE-11 — Dashboard & Reporting

| Field | Detail |
|-------|--------|
| Epic ID | BE-11 |
| Title | Dashboard & Reporting |
| Priority | Medium |
| Depends On | BE-01, BE-02, BE-06, BE-07, BE-08, BE-09 |
| Blocks | None |
| Estimated Effort | Medium |

---

## Summary

Build the admin dashboard summary and reporting endpoints that give station managers and admins operational visibility: today's live operational summary, bay utilisation over time, staff performance metrics, and bookings analysis. These endpoints serve the admin dashboard's real-time panel and the reports section's charts.

---

## Business Value

From the PRD goals:
- *"Enable staff utilisation reporting to improve scheduling efficiency"*
- Bay utilisation target: >80% during operating hours — this report shows current performance vs target
- Managers currently use manual spreadsheets for reporting; these endpoints replace that entirely
- Dashboard summary removes the need to cross-reference multiple screens for daily operational status

---

## Scope

### In Scope

**Dashboard Endpoints**
- `GET /api/v1/dashboard/summary` — today's operational snapshot (Admin, Manager)
  - Total bookings today
  - Active services right now (bookings in `checked_in | in_progress | quality_check | ready`)
  - Pending assignment count (bookings confirmed but no staff assigned)
  - Staff on duty today count
  - Bay utilisation percentage for today
- `GET /api/v1/dashboard/bays` — live bay board (Admin, Manager, Staff) — delegates to `GetBayBoardUseCase` (shared with BE-05)

**Report Endpoints**
- `GET /api/v1/reports/bookings?from=&to=&groupBy=day|week` — bookings count over a date range, groupable by day or week (Admin, Manager)
- `GET /api/v1/reports/bay-utilisation?from=&to=&bayId=` — bay utilisation % per bay per day (Admin, Manager)
- `GET /api/v1/reports/staff-performance?from=&to=&staffId=` — jobs completed per staff member with average service duration (Admin, Manager)

**Domain & Application Layer**
- Use cases: `GetDailySummaryUseCase`, `BookingsReportUseCase`, `BayUtilisationReportUseCase`, `StaffPerformanceReportUseCase`
- No new entities — all reports query existing `Booking`, `StaffAssignment`, `ServiceProgressLog`, `Bay` data
- `IReportRepository` port (or extend `IBookingRepository` with aggregation queries)
- `PrismaReportRepository` with Prisma `groupBy` and `$queryRaw` for complex aggregations

**Caching**
- `dashboard:summary:{date}` cached for 30s (matches bay board refresh rate)
- Report endpoints: no caching (date-ranged queries are too varied; results are pre-aggregated by the DB)

### Out of Scope

- Revenue / financial reporting (payment not in scope per PRD)
- Customer satisfaction metrics (future)
- Export to CSV/PDF (future — v1.0 returns JSON for frontend chart rendering)
- Scheduled report email delivery (future)
- Multi-branch comparison (out of scope per PRD)

---

## User Stories

**BE-11-S1:** As an admin or manager, I can see a live summary of today's operations (total bookings, active now, pending assignment, staff on duty, bay utilisation %) on the dashboard so I can manage the day without opening multiple screens.

**BE-11-S2:** As an admin or manager, I can view a bookings chart for any custom date range, grouped by day or week, so I can identify peak periods and plan staffing accordingly.

**BE-11-S3:** As an admin or manager, I can view bay utilisation for each of the 4 bays over a date range so I can identify underperforming bays or maintenance patterns.

**BE-11-S4:** As an admin or manager, I can view staff performance — total jobs completed and average service duration per technician — over a date range so I can make objective, data-driven staffing decisions.

**BE-11-S5:** As an admin or manager, I can filter the staff performance report by a specific staff member so I can review individual performance history.

**BE-11-S6:** As the system, the dashboard summary endpoint responds in under 100ms so the admin dashboard loads instantly (assisted by Redis caching).

---

## Acceptance Criteria

- [ ] `GET /dashboard/summary` returns today's data: `{ totalBookings, activeNow, pendingAssignment, staffOnDuty, bayUtilisationPct }`
- [ ] `bayUtilisationPct` = (sum of booking slot durations across all bays for today) / (4 bays × operating hours) × 100
- [ ] Dashboard summary cached at `dashboard:summary:{YYYY-MM-DD}` with 30s TTL; invalidated on any booking or progress update
- [ ] `GET /reports/bookings?from=2026-04-01&to=2026-04-30&groupBy=day` returns an array: `[{ date, count }]` for each day in range
- [ ] `GET /reports/bay-utilisation?from=&to=&bayId=` returns `[{ bayId, bayName, date, utilisationPct }]`; `bayId` filter is optional (returns all 4 bays if omitted)
- [ ] `GET /reports/staff-performance?from=&to=` returns `[{ staffId, staffName, jobsCompleted, avgDurationMins }]`; `staffId` filter optional
- [ ] Report endpoints only accessible to `admin` or `manager` role; any other role returns `403`
- [ ] `from` date must not be after `to` date; validation returns `422` with code `INVALID_DATE_RANGE`
- [ ] Maximum date range for report queries: 365 days; longer range returns `422` with code `DATE_RANGE_TOO_LARGE`
- [ ] All report queries complete in under 500ms for a dataset of 10,000 bookings (Prisma `groupBy` with indexed columns)

---

## Technical Notes

- `bayUtilisationPct` calculation in `GetDailySummaryUseCase`:
  ```
  totalMinutesBooked = SUM(slotEnd - slotStart) for active bookings today across all bays
  operatingMinutesPerBay = (closingHour - openingHour) × 60
  utilisationPct = (totalMinutesBooked / (4 × operatingMinutesPerBay)) × 100
  ```
- `BookingsReportUseCase` uses Prisma `groupBy`: `_count: { id: true }`, `by: ['bookingDate']`, filtered by date range
- `StaffPerformanceReportUseCase`: join `StaffAssignment` → `Booking` (status: `completed`) → calculate duration from `slotStart` to `slotEnd` — `Prisma.$queryRaw` may be needed for the average calculation
- `BayUtilisationReportUseCase`: aggregate minutes booked per bay per day; normalise to operating hours
- Operating hours are env-var configured (`OPERATING_HOURS_START`, `OPERATING_HOURS_END`) — not hardcoded
- The `snapshotDashboardMetrics` scheduled job (BE-10) stores pre-aggregated daily records in a `DashboardSnapshot` table (optional optimisation for v2.0 — v1.0 queries live data)

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `GetDailySummaryUseCase` — mock booking counts, verify utilisation calculation
- Unit tests: `BookingsReportUseCase`, `BayUtilisationReportUseCase`, `StaffPerformanceReportUseCase` with mocked data
- Integration test: seed 30 days of bookings → call each report endpoint → verify correct aggregation
- Performance test: 10,000-row dataset → all report endpoints respond in < 500ms
- Role isolation test: staff/customer token on any report endpoint returns `403`
