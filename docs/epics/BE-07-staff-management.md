# BE-07 — Staff Management

| Field | Detail |
|-------|--------|
| Epic ID | BE-07 |
| Title | Staff Management |
| Priority | High |
| Depends On | BE-01, BE-02 |
| Blocks | BE-08 (assignments need staff profiles and availability) |
| Estimated Effort | Medium |

---

## Summary

Build the staff management API — covering staff profiles, weekly availability templates, leave logging, and the "free staff" query that powers the admin's assignment workflow. Staff are the human capacity constraint that, alongside bays, determines how many jobs the station can run concurrently.

---

## Business Value

- Managers waste time on manual scheduling spreadsheets — staff availability in the system eliminates this
- The "free staff" query enables instant, data-driven assignment rather than guesswork
- Leave logging prevents assigning staff to jobs they are not present for
- Staff performance reports (BE-11) depend on the assignment data built here

---

## Scope

### In Scope

**Staff Profile Endpoints**
- `GET /api/v1/staff` — list all staff (Admin, Manager)
- `POST /api/v1/staff` — create a staff account (Admin only; also creates a `User` with role `staff`)
- `GET /api/v1/staff/:id` — get staff profile (Admin, Manager)
- `PUT /api/v1/staff/:id` — update staff profile: specialisations, notes (Admin)
- `GET /api/v1/staff/me/jobs` — staff member views their own assigned jobs for the current day/week
- `GET /api/v1/staff/free?date=&slotStart=&slotEnd=` — list staff who are available (not on leave, availability matches, not double-assigned) for a given slot (Admin, Manager)

**Staff Availability Endpoints**
- `GET /api/v1/staff/:id/availability` — get weekly availability template (Admin, Manager, Staff own)
- `PUT /api/v1/staff/:id/availability` — set/replace weekly availability template (Admin, Staff own)

**Staff Leave Endpoints**
- `GET /api/v1/staff/:id/leave` — list leave entries (Admin, Manager, Staff own)
- `POST /api/v1/staff/:id/leave` — log a leave entry (Admin, Staff own)
- `DELETE /api/v1/staff/:id/leave/:leaveId` — remove a leave entry (Admin)

**Domain & Application Layer**
- `StaffProfile` entity: `id`, `userId`, `specialisations[]`, `notes`
- `StaffAvailability` entity: `dayOfWeek` (0=Mon–6=Sun), `startTime`, `endTime`, `isActive`
- `StaffLeave` entity: `leaveDate`, `fromTime`, `toTime`, `reason`
- Use cases: `CreateStaffUseCase`, `UpdateStaffUseCase`, `GetStaffUseCase`, `ListStaffUseCase`, `GetMyJobsUseCase`, `GetFreeStaffUseCase`, `SetStaffAvailabilityUseCase`, `LogStaffLeaveUseCase`
- `IStaffRepository` port
- `PrismaStaffRepository` implementation

### Out of Scope

- Payroll integration (out of scope per PRD)
- Shift scheduling / roster management (future)
- Specialisation-based automatic assignment matching (future — manual assignment in v1.0)
- Staff mobile app (out of scope; web interface only)

---

## User Stories

**BE-07-S1:** As an admin, I can create a staff account (generating login credentials) so a new technician can access the platform from their first day.

**BE-07-S2:** As an admin or manager, I can view a list of all staff members with their specialisations so I know who can work on what type of job.

**BE-07-S3:** As an admin, I can update a staff member's specialisations and notes so the record reflects their current skills.

**BE-07-S4:** As a staff member, I can define my weekly availability (e.g. Mon–Fri 08:00–17:00) so the system knows when I am normally on shift.

**BE-07-S5:** As an admin, I can set or override a staff member's availability on their behalf so the system is kept accurate.

**BE-07-S6:** As a staff member, I can log a leave day or partial-day absence so I am not assigned jobs while I am away.

**BE-07-S7:** As an admin or manager, I can query which staff are free for a specific date and time slot so I can make assignment decisions instantly, without checking individual schedules manually.

**BE-07-S8:** As a staff member, I can view my assigned jobs for today and the coming week so I can plan my workday.

---

## Acceptance Criteria

- [ ] `POST /staff` creates both a `User` (role: `staff`) and a `StaffProfile` in a single transaction; returns the staff profile with `userId`
- [ ] `GET /staff/free?date=2026-05-01&slotStart=09:00&slotEnd=11:00` returns staff who:
  - Have `StaffAvailability` covering the requested time window on that day of week
  - Have no `StaffLeave` entry overlapping the requested date/time
  - Are not already assigned to another confirmed booking in the same time slot
- [ ] `PUT /staff/:id/availability` replaces the entire availability template (delete all existing, insert new); minimum one slot required
- [ ] `POST /staff/:id/leave` with overlapping existing leave entry returns `409` with code `LEAVE_OVERLAP`
- [ ] A staff member can only access their own jobs (`GET /staff/me/jobs`); accessing another staff member's profile requires Admin/Manager role
- [ ] `GET /staff/me/jobs` returns all bookings assigned to the authenticated staff member for today, sorted by `slotStart` ascending
- [ ] Deactivating a staff user account (`isActive = false` via BE-02) excludes them from `GET /staff/free` results
- [ ] `staff:free:{date}:{slot}` Redis cache (60s TTL) invalidated on `AssignStaffUseCase`, `SetStaffAvailabilityUseCase`, and `LogStaffLeaveUseCase`
- [ ] Creating a staff account is restricted to `admin` role; `manager` or `staff` attempting `POST /staff` returns `403`

---

## Technical Notes

- `GetFreeStaffUseCase` is a read-heavy, frequently called operation — results must be cached in Redis (`staff:free:{date}:{slotStart}:{slotEnd}`) for 60s
- "Free staff" algorithm in the use case:
  1. Load staff with `StaffAvailability` covering the slot's day/time
  2. Exclude those with a `StaffLeave` record overlapping the date/time
  3. Exclude those already in a `StaffAssignment` for a booking that overlaps the time window
  - Steps 2 and 3 can be done via Prisma queries; the orchestration lives in the use case, not the repository
- `StaffAvailability` uses `dayOfWeek: Int` (0 = Monday … 6 = Sunday) — consistent with PRD definition
- `GET /staff/me/jobs` resolves `request.user.sub` → `StaffProfile.userId` → assignments for today

---

## Definition of Done

- All acceptance criteria checked
- Unit tests for `GetFreeStaffUseCase` — all three exclusion conditions tested independently
- Unit tests for `SetStaffAvailabilityUseCase` — full replace behaviour
- Integration test: create staff → set availability → log leave → query free staff for leave day → staff not returned
- Role isolation test: staff token accessing another staff member's profile returns `403`
