# FE-06 — Real-Time Service Progress Tracking (SSE)

| Field | Detail |
|-------|--------|
| Epic ID | FE-06 |
| Title | Real-Time Service Progress Tracking (SSE) |
| Priority | High |
| Depends On | FE-01, FE-03, FE-04 |
| Blocks | None |
| Estimated Effort | Large |

---

## Summary

Build the real-time service progress tracking experience for the customer. The booking detail page subscribes to the backend's SSE stream and updates a visual progress stepper live — no refresh required. When the vehicle reaches the `ready` stage, a "Vehicle Ready" banner triggers automatically. This is the flagship customer-facing feature of the platform.

---

## Business Value

From the PRD: customers' biggest frustration is *"calling multiple times to check if the car is ready"*. This epic directly solves that:
- Real-time updates eliminate the "check in" call cycle
- The "Vehicle Ready" notification (visual + toast + SMS) is the single highest-value moment in the customer journey
- Transparent progress builds trust and increases the likelihood of repeat bookings
- KPI target: 60% reduction in inbound status calls

---

## Scope

### In Scope

**Pages**
- `app/(customer)/bookings/[id]/page.tsx` — booking detail + live progress (Client Component + SSE)

**Feature Module — `features/progress/`**
- `api/progress.api.ts` — `getProgressLog(bookingId)` → `GET /bookings/:id/progress`
- `hooks/useProgressLog.ts` — TanStack Query: initial progress log (REST fetch on mount)
- `hooks/useSSEProgress.ts` — custom hook: opens `EventSource`, appends events to TanStack Query cache, triggers toast on `ready`
- `components/ProgressTracker.tsx` — customer-facing horizontal stepper (the primary visual component)
- `components/ProgressTimeline.tsx` — full vertical timeline of all log entries with timestamps and staff notes
- `components/StageBadge.tsx` — colour-coded stage pill (reused from `BookingStatusBadge` system)
- `components/VehicleReadyBanner.tsx` — full-width animated banner shown when `stage === 'ready'`
- `types/progress.types.ts` — `ProgressEvent`, `ServiceStage`, `ProgressLogEntry`

**`useSSEProgress` Hook Behaviour**
- Opens `EventSource` on mount with `?token={accessToken}` query param (SSE cannot send custom headers)
- On `onmessage`: parses `{ stage, updatedBy, notes, timestamp }` → `queryClient.setQueryData` appends to the progress log cache
- Invalidates `queryKeys.bookings.detail(bookingId)` so the booking status updates on the page
- On `stage === 'ready'`: fires Sonner toast "🎉 Your vehicle is ready for pickup!" + triggers `VehicleReadyBanner`
- On `onerror`: closes the `EventSource`; falls back to polling `useProgressLog` every 30s
- Cleans up `EventSource` on component unmount via `useEffect` return function

**Booking Detail Page Layout**
```
┌─────────────────────────────────────────┐
│  Booking #VSS-20260501-0042             │
│  Toyota Camry · CMB-1234               │
│  Friday 1 May · 09:00 – 11:00 · Bay 2 │
├─────────────────────────────────────────┤
│  [ProgressTracker — horizontal stepper] │
│  Booked ✅ → Checked In ✅ → In Progress 🔵 → Quality Check ○ → Ready ○ │
├─────────────────────────────────────────┤
│  [ProgressTimeline — full log]          │
│  09:47 — Checked In (Nimal)            │
│  10:02 — In Progress "Oil change done" │
├─────────────────────────────────────────┤
│  Services: Oil Change, Tyre Rotation   │
│  Assigned Staff: Nimal K.              │
│  [Cancel Booking] (if cancellable)     │
└─────────────────────────────────────────┘
```

**ProgressTracker Component Design** (from design system)
- Horizontal step sequence: `Booked → Checked In → In Progress → Quality Check → Ready → Completed`
- Past stages: `success-500` filled circle with checkmark
- Current stage: `primary-600` filled circle with pulse animation
- Future stages: `neutral-300` outlined circle
- Connecting lines: `success-500` for completed segments, `neutral-200` for future

**VehicleReadyBanner Component**
- Full-width card with `success-100` background, `success-700` text
- Heading: "Your vehicle is ready! 🎉"
- Sub-text: "Please collect your vehicle from Bay [N]. Thank you for choosing [Station Name]."
- Appears via CSS slide-in animation when `stage === 'ready'`
- Confetti animation using CSS keyframes (no external library)

### Out of Scope

- Staff-side progress updating UI (belongs in FE-07)
- Admin-side progress monitoring (admin sees bay board in FE-08)
- Push notifications (native mobile — out of scope per PRD)
- Progress tracking for admin-internal stages (parts ordering etc. — v1.0 tracks customer-visible stages only)

---

## User Stories

**FE-06-S1:** As a customer, I can open my booking detail page and immediately see where my vehicle is in the service process (via the initial REST fetch), so I have instant context even before the SSE connection is established.

**FE-06-S2:** As a customer, when a staff member advances my vehicle's service stage, my progress stepper updates within 1 second — without me refreshing the page — so I get real-time visibility.

**FE-06-S3:** As a customer, when my vehicle reaches the `ready` stage, a prominent "Vehicle Ready" banner slides in and a toast notification appears so I know immediately to come and collect my vehicle.

**FE-06-S4:** As a customer, I can see a full timeline of all stage changes with timestamps and any staff notes, so I have a complete record of what happened during the service.

**FE-06-S5:** As a customer, if my network connection drops and the SSE stream disconnects, the page automatically falls back to polling every 30 seconds so I still receive updates (with a slight delay).

**FE-06-S6:** As a customer, I can cancel my booking from the detail page (if it is within the cancellation window), so I have a convenient action right where I am reviewing the booking.

**FE-06-S7:** As a customer, I can see which service bay my vehicle is in and which staff member is assigned, so I know exactly where to go when collecting.

---

## Acceptance Criteria

- [ ] On page load, `useProgressLog` fetches the full progress log; the `ProgressTracker` displays the current stage based on the latest log entry
- [ ] `EventSource` connection is established within 500ms of page mount; connection URL includes `?token={accessToken}`
- [ ] A staff member advancing the stage in another browser tab causes the customer's `ProgressTracker` to update within 1 second
- [ ] Each `onmessage` event appends the new `ProgressLogEntry` to `queryKeys.bookings.progress(bookingId)` cache without triggering a refetch
- [ ] When stage reaches `ready`: `VehicleReadyBanner` slides in (CSS animation); Sonner toast fires "Your vehicle is ready for pickup!"
- [ ] `EventSource.onerror` closes the connection and switches to `refetchInterval: 30_000` on `useProgressLog`; a subtle "Live updates paused — refreshing every 30s" notice is shown
- [ ] `EventSource` is closed (`es.close()`) on component unmount — no memory leaks
- [ ] Booking detail shows: booking reference, vehicle (make + model + plate), date/time, bay name, assigned staff name(s), services list
- [ ] Cancel button is rendered only if booking status is `pending` or `confirmed`; clicking opens the `ConfirmDialog`
- [ ] `ProgressTracker` correctly handles a booking that starts in `in_progress` state (e.g. refreshing mid-service) — all past stages shown as completed
- [ ] Page is a Client Component; the initial booking detail and progress log data are fetched client-side on mount (no RSC for this page due to SSE requirement)
- [ ] `VehicleReadyBanner` is not shown for bookings in `completed` or `cancelled` status

---

## Technical Notes

- The `EventSource` is instantiated in `useEffect` with an empty-ish dependency array `[bookingId, accessToken]`; changing `accessToken` (e.g. after a silent refresh) recreates the connection with the new token
- The SSE token is passed as `?token=` query param — this is a known limitation of `EventSource` (no custom headers). The backend validates this token before streaming
- `queryClient.setQueryData` is used for **optimistic** cache updates from SSE — it does not trigger a network request; `invalidateQueries` is called separately to ensure the booking's `status` field is also updated
- Confetti animation: 20-30 CSS `::before` pseudo-elements on `VehicleReadyBanner` with `@keyframes fall` animation — zero JS, zero dependencies
- The polling fallback uses `useProgressLog` with `refetchInterval` set dynamically: `{ refetchInterval: sseActive ? false : 30_000 }` — a boolean `sseActive` ref tracks the connection state

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `useSSEProgress` — mock `EventSource`; verify cache update on message; verify cleanup on unmount; verify toast on `ready`
- Unit tests: `ProgressTracker` — renders correct visual state for each stage combination
- Integration test: mock SSE server → connect `useSSEProgress` → fire message → assert cache updated → assert component re-renders
- Playwright E2E: customer opens booking detail → staff advances stage via API → customer's progress stepper updates without page refresh
- Memory leak test: mount and unmount `useSSEProgress` 100 times — assert no orphaned `EventSource` instances
