# BE-09 — Service Progress & Real-Time SSE

| Field | Detail |
|-------|--------|
| Epic ID | BE-09 |
| Title | Service Progress & Real-Time SSE |
| Priority | High |
| Depends On | BE-01, BE-02, BE-06, BE-08 |
| Blocks | BE-10 (stage-change notifications), BE-11 (reports use progress logs) |
| Estimated Effort | Large |

---

## Summary

Build the service progress tracking API — allowing assigned staff to advance a booking through its lifecycle stages — and the Server-Sent Events (SSE) endpoint that streams stage updates to the customer's browser in real time. This is the feature that eliminates the "call us to check on your car" problem described in the PRD.

---

## Business Value

From the PRD: *"Customers call repeatedly for status."* Real-time progress tracking directly addresses this:
- Reduces inbound calls by an estimated 60% (KPI target)
- Gives customers transparency and confidence, increasing retention
- Creates a clean, digital audit trail of every stage transition per booking
- The 2-tap maximum for stage updates (PRD requirement) keeps the staff interface friction-free

---

## Scope

### In Scope

**Progress API Endpoints**
- `GET /api/v1/bookings/:id/progress` — full progress log for a booking (owner, admin, assigned staff)
- `POST /api/v1/bookings/:id/progress` — advance to next stage (assigned staff, admin, manager)
- `GET /api/v1/bookings/:id/progress/stream` — SSE endpoint streaming stage updates to the booking owner

**Stage Machine (enforced in domain)**
```
booked → checked_in → in_progress → quality_check → ready → completed
```
- Each transition updates both `ServiceProgressLog` and `Booking.status`
- `Booking.advanceTo(stage)` enforces `VALID_TRANSITIONS` — invalid transitions throw `InvalidStageTransitionError`

**SSE Stream Implementation**
- Long-lived HTTP connection with `Content-Type: text/event-stream`
- Authenticated via `?token=` query parameter (SSE does not support custom headers)
- Each stage change in `AdvanceStageUseCase` publishes a Redis Pub/Sub message on channel `booking:{bookingId}:progress`
- Fastify SSE handler subscribes to the channel and forwards messages to the client as SSE events
- Client receives: `data: { stage, updatedBy, notes, timestamp }`
- Connection auto-closes when booking reaches `completed` or `cancelled`

**Domain & Application Layer**
- `ServiceProgressLog` entity: `bookingId`, `stage`, `updatedBy`, `notes`, `timestamp`
- `ServiceStage` enum: `booked | checked_in | in_progress | quality_check | ready | completed`
- `AdvanceStageUseCase`: validates transition → updates booking status → appends progress log → publishes SSE event → triggers notification
- `GetProgressLogUseCase`: returns full progress log for a booking
- `IProgressRepository` port
- `PrismaProgressRepository` implementation

### Out of Scope

- WebSockets (SSE is sufficient for one-directional push; no need for bidirectional)
- Customer initiation of stage changes (staff and admin only)
- Stage rollback / undo (future — stages are append-only)
- Progress tracking for admin-internal workflow (e.g. parts ordering) — v1.0 tracks customer-visible stages only

---

## User Stories

**BE-09-S1:** As an assigned staff member, I can advance a booking's service stage (e.g. from `in_progress` to `quality_check`) so the system and the customer reflect the real-world progress.

**BE-09-S2:** As a staff member, the stage update requires at most 2 interactions (select stage + confirm) so the flow fits into a workshop environment without disrupting work.

**BE-09-S3:** As the system, I reject invalid stage transitions (e.g. jumping from `checked_in` directly to `ready`) so the stage machine integrity is always maintained.

**BE-09-S4:** As an unassigned staff member, I cannot advance the stage on a booking I am not assigned to so job ownership is enforced.

**BE-09-S5:** As a customer, my booking detail page receives live stage updates via SSE without refreshing the browser so I know my vehicle's status in real time.

**BE-09-S6:** As a customer, when my vehicle reaches the `ready` stage I receive an immediate SSE push notification so I know to come and collect it.

**BE-09-S7:** As an admin or manager, I can view the full progress history of any booking (all stages with timestamps and staff notes) so I have a complete audit trail.

**BE-09-S8:** As the system, when a booking reaches `ready` status, a notification job is enqueued to send the customer a "vehicle ready" email and SMS (if opted in).

---

## Acceptance Criteria

- [ ] `POST /bookings/:id/progress { stage: "in_progress", notes: "..." }` by assigned staff returns `201` with the new `ServiceProgressLog` entry
- [ ] `POST /bookings/:id/progress` also updates `Booking.status` to match the new stage atomically (same transaction)
- [ ] Invalid stage transition (e.g. `checked_in → quality_check`) returns `422` with code `INVALID_STAGE_TRANSITION` and the message includes the rejected transition
- [ ] Unassigned staff attempting `POST /bookings/:id/progress` returns `403` with code `NOT_ASSIGNED_TO_BOOKING`
- [ ] Admin and Manager can advance any stage regardless of assignment
- [ ] `GET /bookings/:id/progress` returns all log entries sorted by `timestamp` ascending
- [ ] `GET /bookings/:id/progress/stream` establishes an SSE connection (`200`, `Content-Type: text/event-stream`)
- [ ] Within 500ms of a stage advance, the SSE client for that booking receives a `data:` event with `{ stage, timestamp, updatedBy }`
- [ ] SSE connection token verified as a valid access JWT for the booking owner; invalid token returns `401` and closes the connection
- [ ] SSE stream sends a `data: { stage: "completed", closed: true }` event and closes when the booking is completed
- [ ] `GET /bookings/:id/progress/stream` is accessible to the booking owner only (not other customers)
- [ ] A `ready_for_pickup` notification job is enqueued in BullMQ when stage reaches `ready` (BE-10)
- [ ] All progress log entries include `updatedBy` (staff user ID) for full auditability

---

## Technical Notes

**SSE + Redis Pub/Sub architecture:**
```
AdvanceStageUseCase
  → redis.publish(`booking:${id}:progress`, JSON.stringify(event))

SSE Route Handler:
  const sub = new Redis()  // dedicated subscriber connection (ioredis)
  sub.subscribe(`booking:${id}:progress`)
  sub.on('message', (channel, msg) => reply.raw.write(`data: ${msg}\n\n`))
  request.socket.on('close', () => sub.unsubscribe() && sub.quit())
```
- Each SSE connection requires a **dedicated** ioredis subscriber instance (ioredis `subscribe()` puts the client in subscriber mode — cannot be reused for other commands)
- Use `request.raw` (Node.js `IncomingMessage`) to write raw SSE frames; Fastify's `reply.send()` finalises the response prematurely
- Set response headers: `Cache-Control: no-cache`, `X-Accel-Buffering: no` (for nginx), `Connection: keep-alive`
- Stage transitions and progress log appends happen inside a single Prisma `$transaction` — the Redis publish happens **after** the transaction commits (not inside it) to avoid publishing a stage that was rolled back

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `AdvanceStageUseCase` — valid transitions, invalid transitions, unassigned staff rejection, admin bypass
- Unit tests: `Booking.advanceTo()` for all valid and invalid transitions in `VALID_TRANSITIONS`
- Integration test: advance stage → assert `Booking.status` updated → assert `ServiceProgressLog` entry created
- Integration test: SSE stream — connect client → advance stage via API → assert SSE event received within 500ms
- Load test: 50 concurrent SSE connections for different bookings — no resource leak (check ioredis connection count)
