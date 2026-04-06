# FE-04 — Customer Portal: Booking Wizard & Management

| Field | Detail |
|-------|--------|
| Epic ID | FE-04 |
| Title | Customer Portal — Booking Wizard & Management |
| Priority | Critical |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | FE-06 (progress tracking links from booking detail) |
| Estimated Effort | X-Large |

---

## Summary

Build the customer booking experience end-to-end: the 4-step booking wizard, the customer's bookings list, booking detail view, and cancel/reschedule actions. The booking wizard is the primary commercial action in the entire platform — it must be intuitive, fast, and handle slot conflicts gracefully.

---

## Business Value

- The booking wizard is the conversion point for the >70% online booking adoption KPI
- A clear, progressive wizard reduces drop-off and support calls during the booking process
- My Bookings gives customers ownership of their appointments — reducing cancellation calls
- Inline availability checking means customers never reach the confirmation step only to find the slot is taken

---

## Scope

### In Scope

**Pages**
- `app/(customer)/dashboard/page.tsx` — customer dashboard (PPR: static shell + streamed booking summary)
- `app/(customer)/bookings/page.tsx` — my bookings list (RSC + Suspense)
- `app/(customer)/bookings/new/page.tsx` — 4-step booking wizard (Client Component)
- `app/(customer)/bookings/[id]/page.tsx` — booking detail with progress tracker link (Client Component + SSE, see FE-06)

**Feature Module — `features/bookings/`**
- `api/bookings.api.ts` — all booking API calls: `getMyBookings`, `getById`, `create`, `getAvailableSlots`, `cancel`, `getByIdCached`
- `hooks/useBookings.ts` — TanStack Query: my bookings list, paginated
- `hooks/useCreateBooking.ts` — TanStack mutation: create booking, invalidates `queryKeys.bookings.mine` and `queryKeys.bays.availability`
- `hooks/useAvailableSlots.ts` — TanStack Query: slot availability for a date; 60s `staleTime`
- `hooks/useCancelBooking.ts` — TanStack mutation with `useOptimistic` for instant status change
- `stores/booking-wizard.store.ts` — Zustand: `step`, `vehicleId`, `serviceIds`, `bookingDate`, `timeSlot`, `bayId`; `nextStep()`, `prevStep()`, `setVehicle()`, `setServices()`, `setSlot()`, `reset()`
- `types/booking.types.ts` — `BookingSchema`, `CreateBookingSchema`, `BookingStatusSchema`, inferred TS types

**Booking Wizard — 4 Steps**
1. **Step 1 — Vehicle Selection**: list of customer's vehicles; select one; "Add a vehicle" link to `/customer/vehicles` if none
2. **Step 2 — Service Selection**: grid of active service types filtered by vehicle type; checkbox multi-select; running total duration shown; at least one required
3. **Step 3 — Slot Picker**: calendar date picker → fetch available slots for selected date + services; time slot grid (30-min increments); greyed-out slots are taken; selected slot highlighted
4. **Step 4 — Confirmation**: summary card (vehicle, services, date, time, bay name, estimated duration); submit button calls `useCreateBooking`

**Booking List & Detail**
- `BookingCard.tsx` — compact card: date, time, vehicle plate, services, status badge; "View Details" link
- `BookingList.tsx` — server-fetched list with Suspense skeleton
- `BookingStatusBadge.tsx` — colour-coded pill per status (from design system)
- Customer Dashboard — shows "Upcoming Bookings" (next 3) and a "Book a Service" CTA

**Cancel Flow**
- Cancel button on booking detail: confirmation dialog → `useCancelBooking` → optimistic status flip to `cancelled` → Sonner toast

### Out of Scope

- Reschedule flow (future — API exists, UI deferred to v1.1)
- Booking notes field in wizard (can be added later; not in v1.0 wizard)
- Payment flow (out of scope per PRD)
- Repeat/recurring bookings (future)

---

## User Stories

**FE-04-S1:** As a customer, I can start a new booking from my dashboard by clicking "Book a Service" so I can begin the wizard without searching for a navigation item.

**FE-04-S2:** As a customer, I can select which of my registered vehicles I want to service in Step 1 so the correct services are shown in Step 2.

**FE-04-S3:** As a customer, I only see services applicable to my selected vehicle type (car/van/motorcycle) in Step 2, so I cannot accidentally book a service that doesn't apply to my vehicle.

**FE-04-S4:** As a customer, I can see how long my total service will take (sum of estimated durations) as I select services, so I can plan my day around the appointment.

**FE-04-S5:** As a customer, I can see a calendar in Step 3 and click a date to see available time slots, so I can choose a time that fits my schedule.

**FE-04-S6:** As a customer, time slots that are already fully booked appear greyed out and are not selectable, so I cannot pick an unavailable slot.

**FE-04-S7:** As a customer, I can navigate back between wizard steps to change my selections without losing the data I've already entered.

**FE-04-S8:** As a customer, I see a clear summary of my booking before I confirm so I can verify all details are correct.

**FE-04-S9:** As a customer, after confirming, I see a success screen with my booking reference and a link to view my booking's progress, so I know the booking was created successfully.

**FE-04-S10:** As a customer, I can see all my past and upcoming bookings on the My Bookings page with their current status, so I always know the state of my appointments.

**FE-04-S11:** As a customer, I can cancel an upcoming booking (within the cancellation window) so I can free up the slot if my plans change.

**FE-04-S12:** As a customer, if my attempted slot has just been taken by someone else, I see a clear "Slot no longer available" error and am prompted to pick a different time, so I am never left confused.

---

## Acceptance Criteria

- [ ] Wizard Step 1 lists the customer's vehicles fetched from `GET /customers/me/vehicles`; selecting a vehicle stores `vehicleId` in the wizard store
- [ ] Wizard Step 2 shows only service types where `applicableVehicleTypes` includes the selected vehicle's type; total estimated duration updates live as services are checked/unchecked
- [ ] Wizard Step 3 calendar defaults to tomorrow; past dates are disabled; selecting a date triggers `useAvailableSlots` fetch
- [ ] Slot grid renders one slot per 30-minute increment across all available bays; occupied slots are visually greyed and have `aria-disabled="true"`
- [ ] Wizard Step 4 confirmation card shows: vehicle (make, model, plate), services list, date (formatted), time (formatted), bay name, total estimated duration
- [ ] Submitting Step 4 calls `POST /bookings`; on `201` shows success state with booking ID and "Track Progress" link
- [ ] On `409 BOOKING_CONFLICT` response, wizard returns to Step 3 with an error banner "This slot was just taken — please choose another"
- [ ] "Back" button in each step returns to the previous step with all prior state intact (Zustand persists across step changes)
- [ ] `useCancelBooking` optimistically flips the booking status badge to `cancelled` before the API responds; reverts on error
- [ ] Cancellation confirmation dialog shows booking date and time before the user confirms
- [ ] My Bookings page supports filter by status (`?status=confirmed`) passed as a URL search param
- [ ] Customer Dashboard shows a Suspense-wrapped upcoming bookings section and a "Book a Service" CTA button
- [ ] Booking Wizard wizard store is `reset()` after successful creation to prevent stale state on the next wizard open
- [ ] Step indicators (1–4) show completed, active, and future states visually

---

## Technical Notes

- `BookingWizardStore` uses Zustand (not URL state) because the wizard has complex cross-step interdependencies; the store is reset on completion or on navigating away
- `useAvailableSlots` query key includes `[date, ...serviceIds]` so changing either triggers a new fetch; `staleTime: 60_000` matches backend Redis TTL
- Step 3 slot grid uses `date-fns` `eachMinuteOfInterval` to generate 30-min slots from operating hours; slots are filtered against the API's `available: true/false` response
- The wizard is a single Client Component page; individual steps are sub-components (not separate pages/routes) to avoid losing Zustand state on navigation
- On `409` conflict: use TanStack Query's `onError` callback in `useCreateBooking` to refetch `useAvailableSlots` for the selected date and navigate back to Step 3

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `useBookingWizardStore` — step navigation, vehicle/service/slot setter, reset
- Unit tests: `useCreateBooking` — success path, conflict error handling
- Unit tests: `CreateBookingSchema` — validates and rejects invalid payloads
- Integration test: full wizard flow — select vehicle → select services → pick slot → confirm → success screen
- Playwright E2E: customer books a service slot end-to-end
- Playwright E2E: customer cancels an upcoming booking
