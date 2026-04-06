# BE-05 — Bay Management

| Field | Detail |
|-------|--------|
| Epic ID | BE-05 |
| Title | Bay Management |
| Priority | High |
| Depends On | BE-01, BE-02 |
| Blocks | BE-06 (bookings are allocated to bays) |
| Estimated Effort | Medium |

---

## Summary

Build the API and domain logic for managing the station's 4 physical service bays. Bays are the physical capacity constraint of the entire operation. This epic covers reading bay status, setting maintenance/closed states, assigning bays to bookings, and the concurrency safeguards that prevent a bay from being double-booked.

---

## Business Value

Bays are the scarcest resource in the station:
- The station has exactly 4 bays — this is a confirmed hard constraint
- Every booking must be allocated to a bay before service begins
- Bay status (free / occupied / maintenance / closed) drives the admin dashboard in real time
- Incorrect bay management leads to double-bookings, idle bays, and frustrated customers

---

## Scope

### In Scope

**Bay Endpoints**
- `GET /api/v1/bays` — live status board: all 4 bays with current status, active booking, assigned staff, and current stage (Admin, Manager, Staff)
- `GET /api/v1/bays/:id` — detail of a single bay (Admin, Manager)
- `PATCH /api/v1/bays/:id/status` — set bay status to `active | maintenance | closed` (Admin, Manager)
- `GET /api/v1/bays/availability` — which bays are free for a given date and time slot (Admin, Manager)
- `PATCH /api/v1/bookings/:id/bay` — assign or reassign a bay to a booking (Admin, Manager) — *endpoint defined here, used in BE-06*

**Domain & Application Layer**
- `Bay` entity: `id`, `name` (Bay 1–4), `bayNumber` (1–4), `status: BayStatus`, `notes`
- `BayStatus` value object: `active | maintenance | closed`
- Domain rule: `bayNumber` must be between 1 and 4 (hard constraint)
- `BayHasActiveBookingsError` — raised when trying to set `maintenance` or `closed` on a bay that has upcoming confirmed bookings
- Use cases: `GetBayBoardUseCase`, `GetBayDetailUseCase`, `SetBayStatusUseCase`, `AssignBayUseCase`, `GetBayAvailabilityUseCase`
- `IBayRepository` port
- `PrismaBayRepository` implementation

**Concurrency Protection**
- PostgreSQL advisory lock (`pg_advisory_xact_lock`) on `(bayId, date, slotStart)` hash during slot overlap check
- Redis cache for `bays:all` (30s TTL) — invalidated on any bay status change

### Out of Scope

- More than 4 bays (multi-bay expansion is out of scope for v1.0)
- Bay-level capacity configuration via UI (bay count is seeded, not configurable)
- Equipment or lift tracking per bay (future)

---

## User Stories

**BE-05-S1:** As an admin or manager, I can view the live status of all 4 bays — including which vehicle is in each bay, which staff member is assigned, and what service stage it's at — so I can manage operations at a glance.

**BE-05-S2:** As an admin or manager, I can set a bay to `maintenance` status to prevent it from receiving new bookings while it is being repaired.

**BE-05-S3:** As an admin or manager, I cannot set a bay to `maintenance` or `closed` if it has upcoming confirmed bookings, so I am not silently disrupting customer appointments.

**BE-05-S4:** As an admin or manager, I can see which bays are free for a specific date and time slot so I can assign the correct bay when confirming a booking.

**BE-05-S5:** As an admin or manager, I can assign or reassign a bay to a confirmed booking so the physical allocation is always tracked in the system.

**BE-05-S6:** As the system, when two requests attempt to book the same bay at the same time, only one succeeds and the other receives a conflict error — with no data corruption.

**BE-05-S7:** As a staff member, I can view the current bay status board so I know which bays I am working in today.

---

## Acceptance Criteria

- [ ] `GET /bays` returns all 4 bays with `status`, `activeBooking` (if any), `assignedStaff[]`, and `currentStage` (from latest progress log entry)
- [ ] `PATCH /bays/:id/status` with `{ status: "maintenance" }` returns `200` with the updated bay; no active booking in the bay
- [ ] `PATCH /bays/:id/status` when bay has future `confirmed` bookings returns `409` with `{ code: "BAY_HAS_ACTIVE_BOOKINGS", affectedBookings: [] }`
- [ ] `GET /bays/availability?date=YYYY-MM-DD&slotStart=HH:MM&slotEnd=HH:MM` returns array of free bay IDs for that time window
- [ ] `PATCH /bookings/:id/bay` with a valid `bayId` assigns the bay; returns `200` with updated booking
- [ ] Assigning a bay that is `maintenance` or `closed` returns `422 Unprocessable` with code `BAY_UNAVAILABLE`
- [ ] Concurrent slot-conflict scenario: two simultaneous `POST /bookings` for the same bay/date/slot — exactly one returns `201`, the other returns `409`
- [ ] Bay seed data (4 bays) exists after `npm run seed`; `bayNumber` 1–4 enforced by DB constraint
- [ ] `bays:all` Redis cache is invalidated within 1 second of a `SetBayStatusUseCase` execution
- [ ] Staff role can call `GET /bays` (read-only); any write operation by staff returns `403`

---

## Technical Notes

- Advisory lock key: `hash(bayId + date + slotStart)` using the `hashLockKey()` helper in `PrismaBookingRepository`; lock is released automatically on transaction commit or rollback
- `GetBayBoardUseCase` queries: `Bay → Booking (active only) → StaffAssignment → ServiceProgressLog (latest)` — single Prisma query with nested `include`
- Bay availability check: a bay is "free" if it has no booking with `status NOT IN ('cancelled', 'completed')` overlapping the requested time window AND `bay.status = 'active'`
- The 4-bay hard constraint is enforced at the DB level via `@@check(bayNumber >= 1 && bayNumber <= 4)` in Prisma schema

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `SetBayStatusUseCase` — maintenance with no bookings (pass), with bookings (throws)
- Unit tests: `AssignBayUseCase` — available bay (pass), unavailable bay (throws)
- Integration test: concurrent booking race condition — run 10 parallel requests for same slot, assert exactly 1 success
- Cache invalidation integration test: set bay status → read cached bays within TTL → assert stale value not returned
