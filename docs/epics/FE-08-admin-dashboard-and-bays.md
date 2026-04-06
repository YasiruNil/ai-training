# FE-08 — Admin Portal: Live Operations Dashboard & Bay Management

| Field | Detail |
|-------|--------|
| Epic ID | FE-08 |
| Title | Admin Portal — Live Operations Dashboard & Bay Management |
| Priority | High |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | None |
| Estimated Effort | Large |

---

## Summary

Build the admin portal's operational nerve centre: the live dashboard (daily summary stats, 4-bay status board, active services kanban) and the dedicated bay management page. These are the screens Suresh (station manager) will have open all day — they must refresh automatically and give immediate visual clarity on the state of all 4 bays and in-flight jobs.

---

## Business Value

- The admin dashboard replaces Suresh's current practice of walking the workshop floor to understand bay status — immediate ROI
- Bay utilisation display drives towards the >80% utilisation KPI by making idle bays visually obvious
- The Active Services Kanban gives a real-time view of work in progress without opening individual booking records
- Bay status management (maintenance mode) prevents double-bookings when a bay goes offline — protecting the customer promise

---

## Scope

### In Scope

**Pages**
- `app/(admin)/dashboard/page.tsx` — live operations dashboard (Client Component, auto-refreshes)
- `app/(admin)/bays/page.tsx` — bay management page (Client Component)

**Feature Module — `features/bays/`**
- `api/bays.api.ts` — `getAllBays()`, `getBayDetail(id)`, `setBayStatus(id, status, notes)`, `getBayAvailability(date, slotStart, slotEnd)`
- `hooks/useBays.ts` — TanStack Query with `refetchInterval: 30_000` (30s auto-refresh matches backend cache TTL)
- `hooks/useBayAvailability.ts` — TanStack Query: free bays for a date/slot
- `hooks/useSetBayStatus.ts` — TanStack mutation: optimistic bay status update
- `actions/bay.actions.ts` — `setBayStatusAction` Server Action
- `components/BayStatusBoard.tsx` — 4-column grid of `BayCard` components
- `components/BayCard.tsx` — individual bay card (see design system tokens)
- `components/BayStatusBadge.tsx` — `Free | Occupied | Maintenance | Closed` pill
- `components/BayAssignSelect.tsx` — dropdown for assigning a booking to a bay (used in FE-09)
- `types/bay.types.ts` — `BaySchema`, `BayStatusSchema`, inferred types

**Feature Module — `features/dashboard/`**
- `api/dashboard.api.ts` — `getDailySummary()` → `GET /dashboard/summary`
- `hooks/useDailySummary.ts` — TanStack Query with `refetchInterval: 30_000`
- `components/DailySummaryCards.tsx` — 4 metric cards: Total Bookings, Active Now, Pending Assignment, Bay Utilisation %
- `components/ActiveServicesKanban.tsx` — columns: Checked In | In Progress | Quality Check | Ready; each card shows vehicle, bay, assigned staff, ETA
- `components/BayStatusMiniBoard.tsx` — compact 4-bay row for embedding in other admin pages

**Bay Status Board Design** (from design system)
- 4-column responsive grid (2×2 on tablet, 4×1 on wide desktop)
- Each `BayCard`: left border colour by status (green/amber/red/grey), bay number in mono extrabold, live booking details, staff name, current stage, estimated completion time
- Free bay shows "Assign Booking →" CTA
- Maintenance bay shows "Restore Bay" button
- 30-second `refetchInterval` is visually indicated by a subtle "Live" badge with a pulsing dot

**Bay Management Page**
- Same `BayStatusBoard` component
- Each bay card has an "Edit Status" dropdown: `Active | Maintenance | Closed` + optional notes field
- `setBayStatusAction` confirms the change; if the bay has active bookings, shows a warning modal listing the affected bookings with "Proceed anyway?" option (admin override)
- A small leave management panel for each bay showing any notes/reason

**Admin Dashboard Layout (wireframe)**
```
┌──────────────────────────────────────────────────────┐
│  🟢 Live  Friday 1 May · 12 bookings today           │
├────────────┬────────────┬──────────────┬─────────────┤
│ 12 Today   │ 3 Active   │ 2 Unassigned │ 78% Util.  │
├────────────┴────────────┴──────────────┴─────────────┤
│  BAY STATUS BOARD                                    │
│  [Bay 1 🔶]  [Bay 2 🟢]  [Bay 3 🔴]  [Bay 4 🔶]   │
├──────────────────────────────────────────────────────┤
│  ACTIVE SERVICES KANBAN                              │
│  Checked In (2)  │  In Progress (3)  │  QC (1)      │
└──────────────────────────────────────────────────────┘
```

### Out of Scope

- Bay scheduling calendar (future — currently just status and live booking)
- Bay-level capacity configuration (fixed at 4 per PRD)
- CCTV / sensor integration (future)

---

## User Stories

**FE-08-S1:** As an admin or manager, I can see the current status of all 4 bays at a glance — including vehicle, staff member, current stage, and ETA — so I can manage the floor without walking around.

**FE-08-S2:** As an admin or manager, the bay board and summary stats refresh automatically every 30 seconds so I always see current data without manually refreshing.

**FE-08-S3:** As an admin, I can set a bay to "Maintenance" status with a note (e.g. "Oil leak repair") so it is locked out of new bookings while being serviced.

**FE-08-S4:** As an admin, if I try to set a bay to Maintenance and it has upcoming bookings, I see a warning listing those bookings so I can make an informed decision before proceeding.

**FE-08-S5:** As an admin or manager, I can see the Active Services Kanban grouped by stage so I can see at a glance how many jobs are at each stage of the pipeline.

**FE-08-S6:** As an admin or manager, I can see today's key operational metrics (total bookings, active now, pending assignment, bay utilisation %) on a single screen so I have an immediate daily briefing.

**FE-08-S7:** As an admin, I can restore a Maintenance bay back to Active when the repair is complete so it starts accepting new assignments again.

---

## Acceptance Criteria

- [ ] `BayStatusBoard` renders all 4 bays; each card reflects live `status`, `activeBooking`, `assignedStaff`, and `currentStage`
- [ ] Bay card colour-coding matches design system: green border = `active/free`, amber = `occupied`, red = `maintenance`, grey = `closed`
- [ ] `useBays` refetches every 30s; a "Live •" badge with a CSS pulse animation is visible in the dashboard header
- [ ] `DailySummaryCards` shows: Total Bookings, Active Now, Pending Assignment, Bay Utilisation %; each card links to the relevant filtered list (e.g. clicking "Pending Assignment" filters the bookings list)
- [ ] `ActiveServicesKanban` groups current bookings by stage (`checked_in | in_progress | quality_check | ready`); kanban cards show vehicle plate, bay number, assigned staff, time elapsed
- [ ] Setting a bay to "Maintenance" with no active bookings succeeds immediately and the bay card updates
- [ ] Setting a bay to "Maintenance" with 1+ confirmed future bookings shows a modal: "Bay 2 has 3 upcoming bookings: [list]. Set to Maintenance anyway?" — admin can cancel or proceed
- [ ] Proceeding with maintenance on a bay with bookings calls `setBayStatusAction` and the bay updates; the listed bookings remain (reassignment is manual, handled in FE-09)
- [ ] "Restore Bay" on a maintenance bay sets status back to `active`; bay card updates immediately (optimistic)
- [ ] Admin dashboard page renders the shell instantly (PPR); summary stats and bay board stream in via Suspense
- [ ] `useDailySummary` `refetchInterval: 30_000` is active on the dashboard page
- [ ] All bay management actions restricted to `admin` and `manager` roles (middleware enforces this at the route level)

---

## Technical Notes

- `ActiveServicesKanban` is a pure read component — no drag-and-drop in v1.0; columns are filtered views of the same bookings list
- The "Live •" pulse indicator is a CSS `@keyframes` pulse on a `success-500` dot — no JS interval needed
- `useSetBayStatus` uses `useMutation` with `onMutate` for optimistic update: immediately flips the bay's status in the `bays:all` cache before the server responds
- Admin dashboard page uses PPR: the static shell (header, nav, summary card skeletons) is pre-rendered at the edge; `<Suspense>` boundaries wrap `DailySummaryCards`, `BayStatusBoard`, and `ActiveServicesKanban`
- Kanban ETA: computed as `slotEnd` time from the booking, formatted with `date-fns format(parseISO(slotEnd), 'HH:mm')`

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `BayCard` — renders correct colour class for each `BayStatus`
- Unit tests: `useSetBayStatus` — optimistic update, revert on error, cache invalidation
- Unit tests: `DailySummaryCards` — renders each metric with correct label
- Integration test: simulate 30s elapsed → assert `useBays` refetch triggered → bay card reflects updated data
- Playwright E2E: admin logs in → views bay board → sets bay to maintenance → verifies bay card changes colour
