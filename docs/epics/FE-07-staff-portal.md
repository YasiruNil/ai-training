# FE-07 — Staff Portal

| Field | Detail |
|-------|--------|
| Epic ID | FE-07 |
| Title | Staff Portal |
| Priority | High |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | None |
| Estimated Effort | Large |

---

## Summary

Build the complete staff portal: a focused, tablet-optimised interface where mechanics and technicians see their assigned jobs for the day and advance service stages with minimal friction. The PRD specifies a maximum of 2 interactions to update a stage — this drives every design decision in this epic. The portal also covers weekly availability management.

---

## Business Value

- Staff who can update job stages quickly means the customer's progress tracker (FE-06) stays accurate — fulfilling the real-time transparency promise
- The 2-tap stage update requirement (PRD) is a usability constraint that protects workshop productivity — slow software costs money in a time-driven service environment
- `useOptimistic` gives immediate visual feedback without waiting for the server, making the interface feel instant even on workshop WiFi
- Availability management in-app eliminates the phone/text back-and-forth for scheduling

---

## Scope

### In Scope

**Pages**
- `app/(staff)/dashboard/page.tsx` — today's assigned jobs (RSC + Client islands for stage update buttons)
- `app/(staff)/jobs/[id]/page.tsx` — job detail + stage update form (Client Component)
- `app/(staff)/availability/page.tsx` — weekly availability grid (Client Component)

**Feature Module — `features/progress/` (staff-side)**
- `api/progress.api.ts` — `getProgressLog(bookingId)`, `advanceStage(bookingId, stage, notes)`
- `hooks/useAdvanceStage.ts` — TanStack mutation with `useOptimistic` pattern
- `actions/progress.actions.ts` — `advanceStageAction` Server Action (alternate path for Server Action form pattern)
- `components/StageUpdateForm.tsx` — "Move to: [Next Stage]" button + optional notes textarea; uses `useOptimistic` for instant feedback
- `components/StageBadge.tsx` — shared with FE-06

**Feature Module — `features/staff/` (staff self-service)**
- `api/staff.api.ts` — `getMyJobs()`, `getMyAvailability()`, `setMyAvailability()`
- `hooks/useMyJobs.ts` — TanStack Query: today's + upcoming jobs for the authenticated staff member
- `hooks/useStaffAvailability.ts` — TanStack Query: staff's weekly availability template
- `actions/availability.actions.ts` — `setAvailabilityAction` Server Action (replaces entire template)
- `components/JobCard.tsx` — large, touch-friendly card: vehicle, services, bay, slot time, stage badge, "Update Stage" button
- `components/JobList.tsx` — sorted by `slotStart` ascending, grouped by date
- `components/AvailabilityGrid.tsx` — 7-day × time-slot toggle grid

**Stage Update UX (2-tap requirement)**
- Tap 1: "Move to: Quality Check" primary button on job card / detail page
- Tap 2: Optional notes textarea + "Confirm" button; notes are pre-optional — pressing the same button again without notes also submits
- `useOptimistic` flips the stage badge immediately on Tap 1; server confirms asynchronously
- Invalid transitions show an error toast; optimistic update is reverted

**Staff Dashboard Layout**
```
┌─────────────────────────────────────┐
│  My Jobs — Friday 1 May · 3 jobs   │
├─────────────────────────────────────┤
│ 09:00  Toyota Camry (CMB-1234)     │
│        Bay 2 · Oil Change, Tyre R. │
│        🔵 In Progress               │
│        [Move to: Quality Check]     │
├─────────────────────────────────────┤
│ 11:30  Honda CB500 (WP-5678)       │
│        Bay 3 · Full Service         │
│        ○ Pending Check-In           │
│        [Check In]                   │
├─────────────────────────────────────┤
│ 14:00  Ford Transit (CAB-9012)     │
│        Bay 1 · Brake Inspection     │
│        ○ Confirmed                  │
├─────────────────────────────────────┤
```

**Weekly Availability Grid**
- 7 columns (Mon–Sun) × time slots (e.g. 08:00–18:00 in 1-hour increments)
- Each cell is a toggle; selected = available; saved as a batch Server Action (`setAvailabilityAction`)
- Shows existing availability pre-filled from `useStaffAvailability`

### Out of Scope

- Staff-to-staff messaging (future)
- Staff seeing other staff's jobs (scoped to own assignments only)
- Shift scheduling / roster management (manager function in FE-10)
- Push notifications to staff (mobile app — out of scope per PRD)

---

## User Stories

**FE-07-S1:** As a staff member, I see all my assigned jobs for today, sorted by slot time, on my dashboard as soon as I log in, so I can immediately plan my day.

**FE-07-S2:** As a staff member, I can advance a job's service stage with at most 2 taps (tap button → optionally add notes + confirm) so I spend minimal time on admin in a busy workshop.

**FE-07-S3:** As a staff member, when I tap "Move to: Quality Check", the stage badge updates immediately (optimistically) so I see the change instantly without waiting for a server response.

**FE-07-S4:** As a staff member, I can open a job's detail page to see the vehicle details, full service list, assigned bay, and complete stage history, so I have all the context I need before starting work.

**FE-07-S5:** As a staff member, I cannot advance a job I am not assigned to — the stage update button simply doesn't appear for those bookings, so I can only modify my own assignments.

**FE-07-S6:** As a staff member, I can set my weekly availability by toggling time slots on a grid, so the manager can see when I am available for assignments.

**FE-07-S7:** As a staff member, my interface works well on a 10-inch tablet in landscape mode and all interactive elements have large enough touch targets, so I can use it with work gloves on if needed.

---

## Acceptance Criteria

- [ ] Staff dashboard fetches `GET /staff/me/jobs` and renders jobs sorted by `slotStart` ascending; only today's jobs shown by default, with a "View Upcoming" tab for future jobs
- [ ] `JobCard` displays: slot time, vehicle (make, model, plate), bay number, service list, current stage badge
- [ ] "Move to: [Next Stage]" button label dynamically shows the next valid stage name; no button shown when booking is `completed` or `cancelled`
- [ ] Tapping "Move to: [Stage]" immediately updates the stage badge via `useOptimistic`; if the server returns an error, the badge reverts and a Sonner error toast is shown
- [ ] Optional notes textarea appears below the confirm button; submitting with empty notes is valid
- [ ] Advancing a stage also invalidates `queryKeys.bookings.detail(bookingId)` and `queryKeys.staff.myJobs` to keep the list fresh
- [ ] Job detail page shows: vehicle info, all services, bay, assigned staff list, full `ProgressTimeline`, `StageUpdateForm`
- [ ] `ProgressTimeline` on the job detail page shows all stage transitions with timestamps and any notes recorded
- [ ] Availability grid pre-fills from `GET /staff/:id/availability`; toggling a cell updates local state; "Save Availability" triggers `setAvailabilityAction`
- [ ] `setAvailabilityAction` replaces the full availability template; success shows toast "Availability saved"; on error reverts to the previous state
- [ ] All interactive elements on the Staff Portal have minimum 44px touch targets (WCAG 2.1 AA)
- [ ] Staff sidebar navigation: Dashboard, My Jobs, Availability; active item highlighted with `primary-600` accent
- [ ] Unauthenticated access or customer/admin token redirected to appropriate portal by middleware (FE-01)

---

## Technical Notes

- `useOptimistic` pattern for stage updates:
  ```tsx
  const [optimisticStage, setOptimisticStage] = useOptimistic(currentStage)
  // On button tap:
  startTransition(async () => {
    setOptimisticStage(nextStage)           // instant UI
    await advanceStageAction(bookingId, nextStage, notes)  // server
  })
  ```
- The "next stage" label is computed from `VALID_TRANSITIONS[currentStage][0]` — a client-side constant matching the backend's domain rule
- Staff dashboard is a hybrid RSC + Client island: the job list shell is server-rendered (no loading spinner), individual `StageUpdateForm` components within each `JobCard` are Client Components
- `AvailabilityGrid` stores draft state in `useState` locally; only commits to the server on "Save" — no auto-save to avoid accidental partial updates
- Minimum touch target enforcement: all buttons in the staff portal use `className="min-h-[44px] min-w-[44px]"` globally enforced by the `Button` component's `lg` size variant

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `StageUpdateForm` — renders correct next stage label, optimistic update, error revert
- Unit tests: `useAdvanceStage` — success path, error path, cache invalidation
- Unit tests: `AvailabilityGrid` — toggles correctly, submits full template on save
- Playwright E2E: staff logs in → sees today's jobs → advances a stage → badge updates
- Mobile/tablet viewport test: all pages render correctly at 1024px landscape (iPad Pro size)
- Touch target audit: all interactive elements ≥ 44px (automated with axe-core)
