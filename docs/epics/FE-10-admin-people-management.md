# FE-10 — Admin Portal: People Management (Staff & Customers)

| Field | Detail |
|-------|--------|
| Epic ID | FE-10 |
| Title | Admin Portal — People Management (Staff & Customers) |
| Priority | Medium |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | None |
| Estimated Effort | Medium |

---

## Summary

Build the admin's staff directory and customer directory. Admins can view, search, and manage staff profiles (including setting availability overrides and deactivating accounts) and browse customer profiles with their vehicle history. These are reference and management screens, not transactional ones — they support the operational work done in FE-09.

---

## Business Value

- Staff directory gives managers a single place to understand team capacity and specialisations — replacing scattered notes
- Customer directory enables the receptionist role (PRD Section 4) to assist walk-in customers by quickly looking up their history
- Account deactivation (for former employees) is a security requirement — without it, access control has permanent gaps

---

## Scope

### In Scope

**Pages**
- `app/(admin)/staff/page.tsx` — staff directory (RSC + Client search)
- `app/(admin)/staff/[id]/page.tsx` — staff profile: specialisations, assignments, availability (Client Component)
- `app/(admin)/customers/page.tsx` — customer directory (RSC + Client search)
- `app/(admin)/customers/[id]/page.tsx` — customer profile: vehicles + full booking history (RSC + Suspense)

**Feature Module — `features/staff/` (admin-facing)**
- `api/staff.api.ts` additions: `listAllStaff()`, `getStaffDetail(id)`, `createStaff(dto)`, `updateStaff(id, dto)`, `deactivateStaff(id)`
- `hooks/useStaff.ts` — TanStack Query: all staff list
- `hooks/useStaffDetail.ts` — TanStack Query: single staff with assignments
- `actions/staff.actions.ts` — `createStaffAction`, `updateStaffAction`, `deactivateStaffAction` (Server Actions)
- `components/StaffCard.tsx` — compact card: name, specialisations, active assignments count, status badge
- `components/StaffList.tsx` — searchable, paginated list
- `components/StaffProfileForm.tsx` — update specialisations and notes (`useActionState`)
- `components/StaffCreateForm.tsx` — create new staff account: name, email, phone, specialisations, initial password (or email invite)

**Feature Module — `features/customers/` (admin-facing additions)**
- `api/customers.api.ts` additions: `listAllCustomers(filters)`, `getCustomerDetail(id)`, `createCustomerAdmin(dto)`
- `hooks/useCustomers.ts` — TanStack Query: all customers
- `hooks/useCustomerDetail.ts` — TanStack Query: single customer with vehicles and booking count
- `actions/customer.actions.ts` — `createCustomerAdminAction` (Server Action: admin creates a customer manually)
- `components/CustomerTable.tsx` — TanStack Table: name, email, phone, vehicle count, last service date
- `components/CustomerCard.tsx` — summary card for customer profile page header
- `components/CustomerForm.tsx` — create customer form (admin): name, email, phone, address, SMS opt-in

**Staff Profile Page**
- Header: name, role badge, status (active/inactive), specialisations list
- "Edit Profile" → opens `StaffProfileForm` (specialisations multi-input, notes textarea)
- "Deactivate Account" button (with `ConfirmDialog`) → `deactivateStaffAction`; deactivated staff show a red "Inactive" badge
- "Reactivate Account" button shown when inactive
- Availability tab: read-only view of staff's `StaffAvailability` template; "Edit Availability" opens the `AvailabilityGrid` (from FE-07, reused here by admin)
- Assignments tab: recent and upcoming assignments (last 30 days); links to booking detail

**Customer Profile Page**
- Header: name, email, phone, member since date, total booking count
- Vehicles tab: list of registered vehicles with "Add Vehicle" button (admin can add on behalf)
- History tab: full service history (`'use cache'` RSC with `cacheTag('customer-history-{id}')`)
- Bookings tab: upcoming and past bookings list with links to detail

### Out of Scope

- Staff payroll or performance appraisal (future)
- Customer loyalty programme (out of scope per PRD)
- Bulk customer import (future)
- Staff scheduling / shift creation (future — availability is set by staff themselves or overridden by admin here)

---

## User Stories

**FE-10-S1:** As an admin, I can search the staff directory by name or specialisation so I can quickly find which staff members can handle a specific type of job.

**FE-10-S2:** As an admin, I can create a new staff account (with name, email, specialisations) so a new employee is set up in the system before their first day.

**FE-10-S3:** As an admin, I can deactivate a staff member's account so that a former employee immediately loses access to the system.

**FE-10-S4:** As an admin, I can reactivate a deactivated staff account if a former employee returns, without creating a duplicate account.

**FE-10-S5:** As an admin, I can update a staff member's specialisations and notes so the record reflects their current skills and certifications.

**FE-10-S6:** As an admin or manager, I can search the customer directory by name, email, or phone so I can quickly assist walk-in or phone customers.

**FE-10-S7:** As an admin or manager, I can view a customer's full profile including their registered vehicles and complete service history so I have all the context needed to assist them.

**FE-10-S8:** As an admin or manager, I can create a new customer profile manually so I can register walk-in customers who haven't self-registered.

**FE-10-S9:** As an admin, I can view a staff member's upcoming assignments so I can understand their workload before making new assignments.

---

## Acceptance Criteria

- [ ] Staff directory renders as a searchable, paginated list; search field queries `GET /staff?search=` with 300ms debounce
- [ ] `StaffCard` shows: full name, specialisations tags, today's assignment count, active/inactive badge
- [ ] `createStaffAction` creates both a `User` (role: `staff`) and `StaffProfile`; on success the new staff member appears in the list
- [ ] "Deactivate Account" button opens `ConfirmDialog` with "This staff member will immediately lose access"; confirming calls `deactivateStaffAction`
- [ ] Deactivated staff member's card shows a red "Inactive" badge; they no longer appear in `useFreeStaff` results (verified via API)
- [ ] "Reactivate Account" button is shown only on inactive profiles; activating restores the account and the badge changes to "Active"
- [ ] Staff profile page "Assignments" tab shows upcoming bookings (status: `confirmed`, `checked_in`, `in_progress`) linked to booking detail pages
- [ ] Customer directory renders as a `DataTable` with columns: Name, Email, Phone, Vehicles, Last Service, Actions
- [ ] Customer search supports `?search=` URL param; filters by name, email, or phone
- [ ] Customer profile page "Vehicles" tab lists vehicles with `VehicleCard` (same component as customer portal, FE-05); admin can add a vehicle via inline form
- [ ] Customer profile page "History" tab uses `'use cache'` RSC; shows service history grouped by vehicle
- [ ] `createCustomerAdminAction` creates a `User` (role: `customer`) + `Customer` profile; on success redirects to the new customer's profile page
- [ ] All people management pages restricted to `admin` and `manager` roles; staff token receives `403`
- [ ] Account deactivation is restricted to `admin` role only; `manager` attempting deactivation returns `403`

---

## Technical Notes

- `StaffCreateForm` in v1.0 sets a temporary password provided by the admin (no email invite flow in v1.0 — that is a BE-02 future enhancement). The admin manually communicates the credentials to the new employee
- `AvailabilityGrid` component is built in FE-07 (staff portal); this epic **reuses** it in the admin staff profile page — no duplication
- Customer profile "History" tab is the same `'use cache'` RSC pattern as FE-05's customer history page; the cache tag includes the customer ID: `cacheTag('customer-history-{id}')`
- `useCustomerDetail` uses a composite include in the API response: `{ customer, vehicles, bookingCount, lastServiceDate }` — reduces page load to a single network request

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `StaffCard` — renders active/inactive states correctly
- Unit tests: `createStaffAction` — happy path, email already exists error
- Unit tests: `deactivateStaffAction` — success, verify staff no longer in `useFreeStaff`
- Integration test: create staff → verify appears in list → deactivate → verify not in free staff query
- Playwright E2E: admin creates a new customer profile → views profile → adds vehicle → sees in vehicle tab
