# BE-08 — Staff Assignment

| Field | Detail |
|-------|--------|
| Epic ID | BE-08 |
| Title | Staff Assignment |
| Priority | High |
| Depends On | BE-01, BE-02, BE-06, BE-07 |
| Blocks | BE-09 (progress updates require assigned staff) |
| Estimated Effort | Small–Medium |

---

## Summary

Build the API for assigning and unassigning staff technicians to confirmed bookings. Admin and managers use this to allocate the right people to each job. The assignment record is the authorisation gate for staff to advance a service stage — only assigned staff (or admin/manager) may update progress on a booking.

---

## Business Value

- Replaces the manual whiteboard/spreadsheet assignment process managers currently use
- Creates an accountable, auditable record of who performed which service
- Prevents any staff member from touching a job they were not assigned to
- Feeds the staff performance report (BE-11) with who-did-what data

---

## Scope

### In Scope

**Assignment Endpoints**
- `POST /api/v1/bookings/:id/assignments` — assign one or more staff to a booking (Admin, Manager)
- `DELETE /api/v1/bookings/:id/assignments/:staffId` — remove a staff member from a booking (Admin, Manager)
- `GET /api/v1/bookings/:id/assignments` — list all staff assigned to a booking (Admin, Manager, assigned Staff)

**Domain & Application Layer**
- `StaffAssignment` entity: `bookingId`, `staffId`, `assignedBy`, `assignedAt`
- Domain rule: a staff member can only be assigned to a booking once (no duplicates per booking)
- Domain rule: staff can only be assigned to bookings with status `confirmed`, `checked_in`, or `in_progress`; assigning to `completed` or `cancelled` is rejected
- Use cases: `AssignStaffUseCase`, `RemoveStaffAssignmentUseCase`, `ListAssignmentsUseCase`
- `IAssignmentRepository` port (or extend `IStaffRepository`)
- `PrismaAssignmentRepository` implementation (or extend `PrismaStaffRepository`)

**Notification Trigger**
- After successful assignment, `INotificationService.staffAssigned(bookingId, staffIds[])` is called — this enqueues a BullMQ job (delivered by BE-10)

### Out of Scope

- Automatic assignment based on specialisation matching (future)
- Multi-team or sub-team assignment (future)
- Assignment approval workflow (future)

---

## User Stories

**BE-08-S1:** As an admin or manager, I can assign one or more staff members to a confirmed booking so they know they are responsible for that job.

**BE-08-S2:** As an admin or manager, I can remove a staff member from a booking (e.g. if they call in sick) and replace them with someone else.

**BE-08-S3:** As an admin or manager, I can see which staff are assigned to any booking so I can verify the allocation is correct before the vehicle arrives.

**BE-08-S4:** As an assigned staff member, I can view which bookings I am assigned to in my jobs list so I can prepare for the day's work.

**BE-08-S5:** As the system, only staff members who are assigned to a booking (or admin/manager) can advance its service stage — anyone else attempting to update progress is rejected.

**BE-08-S6:** As an admin or manager, I am notified (via the notification system) when a staff assignment is made so I have an audit trail of allocation decisions.

---

## Acceptance Criteria

- [ ] `POST /bookings/:id/assignments` with `{ staffIds: [uuid, uuid] }` creates one `StaffAssignment` record per staff ID; returns `201` with the full assignments list
- [ ] Assigning the same staff member twice to the same booking returns `409` with code `STAFF_ALREADY_ASSIGNED`
- [ ] Assigning staff to a `completed` or `cancelled` booking returns `422` with code `BOOKING_NOT_ASSIGNABLE`
- [ ] Assigning a staff member who is on leave or not available for the booking's time slot returns `422` with code `STAFF_NOT_AVAILABLE` (uses `GetFreeStaffUseCase` check)
- [ ] `DELETE /bookings/:id/assignments/:staffId` removes the assignment; returns `200` with the remaining assignments list
- [ ] Removing a staff member who is not assigned to the booking returns `404` with code `ASSIGNMENT_NOT_FOUND`
- [ ] `GET /bookings/:id/assignments` returns all current staff assignments for the booking
- [ ] An unassigned staff member attempting `POST /bookings/:id/progress` (BE-09) returns `403 Forbidden`
- [ ] After successful assignment, a BullMQ notification job is enqueued (verified by inspecting the queue in tests)
- [ ] `staff:free:{date}:{slot}` cache is invalidated after assignment (preventing the newly-assigned staff from appearing as "free" again)

---

## Technical Notes

- `AssignStaffUseCase` calls `INotificationService.staffAssigned()` — the port decouples the use case from BullMQ
- The "is the staff member free?" check in `AssignStaffUseCase` reuses `GetFreeStaffUseCase` logic (or a shared private method); it does not duplicate the query
- The authorisation check in `AdvanceStageUseCase` (BE-09): `IAssignmentRepository.isStaffAssigned(bookingId, staffId)` — a lightweight query, not a full fetch
- `assignedBy` is set to `request.user.sub` (the admin/manager making the assignment) — useful for audit reports

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `AssignStaffUseCase` — happy path, duplicate assignment, invalid booking status, unavailable staff
- Unit tests: `RemoveStaffAssignmentUseCase` — happy path, not found
- Integration test: assign staff → confirm assignment appears in GET → remove → confirm gone
- Authorisation test: unassigned staff attempting progress update returns `403`
