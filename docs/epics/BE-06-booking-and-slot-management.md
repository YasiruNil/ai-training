# BE-06 — Booking & Slot Management

| Field | Detail |
|-------|--------|
| Epic ID | BE-06 |
| Title | Booking & Slot Management |
| Priority | Critical |
| Depends On | BE-01, BE-02, BE-03, BE-04, BE-05 |
| Blocks | BE-08 (assignments), BE-09 (progress), BE-10 (notifications) |
| Estimated Effort | X-Large |

---

## Summary

The booking system is the core commercial engine of the platform. This epic implements all booking lifecycle operations: querying available slots, creating bookings (customer self-service and admin walk-in), confirming, cancelling, rescheduling, and enforcing the no-double-booking constraint across 4 bays. Every booking has a status that progresses through a defined state machine.

---

## Business Value

- Online bookings eliminate the station's reliance on phone/walk-in scheduling — target >70% adoption
- Slot availability queries give customers a real-time view of when they can be served
- Preventing double-bookings protects customer trust and the station's reputation
- Admin manual booking capability handles walk-ins seamlessly
- Reminder notifications (triggered from this epic, delivered by BE-10) reduce no-shows

---

## Scope

### In Scope

**Booking Endpoints**
- `GET /api/v1/bookings/availability?date=&service_ids=` — returns available time slots and free bays for a given date and service combination (public — no auth required for the slot picker)
- `POST /api/v1/bookings` — create a booking (Customer, Admin, Manager)
- `GET /api/v1/bookings/me` — customer's own bookings (paginated, filterable by status)
- `GET /api/v1/bookings` — all bookings (Admin, Manager — paginated, filterable by date/status/bay/customer)
- `GET /api/v1/bookings/:id` — single booking detail (owner, admin, assigned staff)
- `PATCH /api/v1/bookings/:id/confirm` — admin/manager confirms a pending booking
- `PATCH /api/v1/bookings/:id/cancel` — cancel a booking (owner within cutoff, or admin/manager any time)
- `PATCH /api/v1/bookings/:id/reschedule` — change date/slot (owner within cutoff, admin/manager any time)
- `PATCH /api/v1/bookings/:id/bay` — assign or reassign a bay (Admin, Manager) — shared with BE-05

**Booking Status Machine**

```
PENDING → CONFIRMED → CHECKED_IN → IN_PROGRESS → QUALITY_CHECK → READY → COMPLETED
PENDING → CANCELLED
CONFIRMED → CANCELLED
```

**Domain & Application Layer**
- `Booking` entity with `confirm()`, `advanceTo()`, `canCancel()` methods
- `TimeSlot` value object with `overlaps()` method
- `BookingStatus` enum + `VALID_TRANSITIONS` map
- Domain exceptions: `BookingConflictError`, `BayUnavailableError`, `CancellationWindowExpiredError`, `InvalidStageTransitionError`
- Use cases: `CreateBookingUseCase`, `ConfirmBookingUseCase`, `CancelBookingUseCase`, `RescheduleBookingUseCase`, `GetAvailableSlotsUseCase`, `GetBookingUseCase`, `ListBookingsUseCase`, `ListMyBookingsUseCase`
- `IBookingRepository` port with `findOverlapping()`, `findActiveByBayId()`, `save()`, `update()`
- `PrismaBookingRepository` with advisory lock implementation

**Availability Algorithm**
- Operating hours: configured station-wide (e.g. 08:00–18:00)
- Slot granularity: 30-minute increments
- A slot is "available" for a combination of services if:
  - At least one bay is `active`
  - No confirmed/in-progress booking occupies that bay in the requested time window
  - The total `estimatedDurationMins` of selected services fits within station closing time

### Out of Scope

- Recurring bookings (future)
- Online payment at booking time (out of scope per PRD)
- Waitlist for fully-booked slots (future)
- Customer-facing reschedule UI (handled by frontend, API covered here)

---

## User Stories

**BE-06-S1:** As a customer, I can query available time slots for a specific date and set of services so I can see exactly when I can bring my vehicle in.

**BE-06-S2:** As a customer, I can create a booking by selecting my vehicle, desired services, date, time slot, and a bay so my appointment is confirmed in the system.

**BE-06-S3:** As a customer, I receive immediate confirmation (response includes booking ID and status `pending`) after submitting a booking request.

**BE-06-S4:** As an admin or manager, I can confirm a pending booking, moving it to `confirmed` status so the customer knows their appointment is locked in.

**BE-06-S5:** As a customer, I can cancel my booking up to the configurable cancellation cutoff (e.g. 2 hours before) so I can manage my schedule without penalty.

**BE-06-S6:** As an admin or manager, I can cancel any booking at any time so the station can handle exceptional circumstances.

**BE-06-S7:** As an admin or manager, I can reschedule any booking to a new date and slot so the station can accommodate changes.

**BE-06-S8:** As a customer, I can see all my bookings with their current status so I always know the state of each appointment.

**BE-06-S9:** As an admin or manager, I can filter the bookings list by date range, status, bay, and customer so I can manage daily operations efficiently.

**BE-06-S10:** As the system, when a slot is already taken, any booking attempt for the same bay, date, and overlapping time returns a conflict error — even under concurrent load.

**BE-06-S11:** As an admin, I can manually create a booking on behalf of a walk-in customer so their visit is tracked in the system the same way as an online booking.

---

## Acceptance Criteria

- [ ] `GET /bookings/availability?date=2026-05-01&service_ids=uuid1,uuid2` returns slots grouped by bay with `{ bayId, bayName, slots: [{ slotStart, slotEnd, available }] }`
- [ ] `POST /bookings` with valid body creates a `Booking` with `status: pending`; returns `201`
- [ ] Booking with overlapping bay/date/slot returns `409` with code `BOOKING_CONFLICT`
- [ ] Booking for a `maintenance` or `closed` bay returns `422` with code `BAY_UNAVAILABLE`
- [ ] `PATCH /bookings/:id/confirm` transitions `pending → confirmed`; invalid status transitions return `422` with code `INVALID_STAGE_TRANSITION`
- [ ] `PATCH /bookings/:id/cancel` by the booking owner within the cutoff window succeeds; past the cutoff returns `422` with code `CANCELLATION_WINDOW_EXPIRED`
- [ ] `PATCH /bookings/:id/cancel` by admin/manager succeeds regardless of cutoff
- [ ] `PATCH /bookings/:id/reschedule` with a valid new slot updates `bookingDate`, `slotStart`, `slotEnd`; re-runs slot overlap check on new slot
- [ ] `GET /bookings/me` returns only the authenticated customer's own bookings; supports `?status=confirmed&page=1&perPage=10`
- [ ] `GET /bookings` (admin) supports filters: `?date=`, `?status=`, `?bayId=`, `?customerId=`, `?page=`, `?perPage=`
- [ ] A customer cannot view another customer's booking (`403`)
- [ ] A staff member can view a booking only if they are assigned to it
- [ ] Availability cache (`availability:{date}`) invalidated after `CreateBookingUseCase` and `CancelBookingUseCase` complete
- [ ] Concurrent load test: 20 simultaneous requests for the same slot → exactly 1 `201`, all others `409`
- [ ] Booking with `serviceIds` of services not applicable to the selected vehicle type returns `422` with code `SERVICE_VEHICLE_TYPE_MISMATCH`

---

## Technical Notes

- Cancellation cutoff is a configurable value (e.g. `CANCELLATION_CUTOFF_HOURS=2` env var); the domain rule `booking.canCancel(cutoffHours, hoursUntilSlot)` computes this
- Advisory lock key scoped to `(bayId, bookingDate, slotStart)` — not the full time range — is sufficient because the `findOverlapping()` query checks for any overlap within the transaction
- `GetAvailableSlotsUseCase` generates slot candidates from operating hours (from env config) and filters against existing bookings; Redis caches the result for 60s
- The `createdById` field on `Booking` tracks whether the booking was created by the customer themselves or by an admin on their behalf
- `BookingServiceItem` junction records are created atomically inside the same unit-of-work transaction as the `Booking` row

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `CreateBookingUseCase` (happy path, slot conflict, bay unavailable, service type mismatch)
- Unit tests: `CancelBookingUseCase` (within window, past window, admin override)
- Unit tests: `Booking.canCancel()`, `Booking.advanceTo()`, `TimeSlot.overlaps()`
- Integration test: concurrent double-booking prevention (race condition test)
- Integration test: full booking lifecycle — create → confirm → check-in → complete
- Availability endpoint response time < 200ms under normal load (cached path)
