# FE-09 — Admin Portal: Booking & Assignment Management

| Field | Detail |
|-------|--------|
| Epic ID | FE-09 |
| Title | Admin Portal — Booking & Assignment Management |
| Priority | High |
| Depends On | FE-01, FE-02, FE-03, FE-08 |
| Blocks | None |
| Estimated Effort | Large |

---

## Summary

Build the admin's booking management screens: a filterable bookings list, individual booking detail with bay and staff assignment dropdowns, manual walk-in booking creation, and confirm/cancel actions. These screens are where Suresh's daily operational work happens — assigning the right staff to the right job in the right bay.

---

## Business Value

- Booking management is the administrative core of the station's operations
- Manual booking creation handles walk-in customers who don't use the self-service portal — a critical fallback for the station
- Bay and staff assignment is the key daily action that turns a confirmed booking into a real job — getting this UX right reduces assignment time from minutes to seconds

---

## Scope

### In Scope

**Pages**
- `app/(admin)/bookings/page.tsx` — all bookings list with filters (RSC + Client Table)
- `app/(admin)/bookings/new/page.tsx` — manual walk-in booking creation form (Client Component)
- `app/(admin)/bookings/[id]/page.tsx` — booking detail: assign bay, assign staff, confirm, cancel (Client Component)

**Feature Module — `features/bookings/` (admin-facing additions)**
- `api/bookings.api.ts` additions: `listAllBookings(filters)`, `confirmBooking(id)`, `assignBay(id, bayId)`, `getAvailableSlots(date, serviceIds)`
- `hooks/useAllBookings.ts` — TanStack Query with URL-synced filters (`status`, `date`, `bayId`, `search`)
- `hooks/useConfirmBooking.ts` — TanStack mutation
- `hooks/useAssignBay.ts` — TanStack mutation with optimistic update
- `actions/booking.actions.ts` — `confirmBookingAction`, `cancelBookingAction`, `assignBayAction` (Server Actions)

**Feature Module — `features/staff/` (admin-facing additions)**
- `api/staff.api.ts` additions: `getFreeStaff(date, slotStart, slotEnd)`, `assignStaff(bookingId, staffIds)`, `removeStaffAssignment(bookingId, staffId)`
- `hooks/useFreeStaff.ts` — TanStack Query: free staff for a booking's slot
- `hooks/useAssignStaff.ts` — TanStack mutation
- `actions/assignment.actions.ts` — `assignStaffAction`, `removeAssignmentAction` (Server Actions)
- `components/StaffAssignDropdown.tsx` — multi-select dropdown of free staff; shows specialisations; "Assign" button

**Booking List Page**
- `DataTable` (from FE-12 shared component) with TanStack Table: columns — Date, Time, Customer, Vehicle, Bay, Status, Actions
- Filters panel: date range picker, status multi-select, bay select, free-text search
- URL search params sync: `?date=&status=&bayId=&search=&page=` — shareable filtered links
- "New Walk-in Booking" button → `/admin/bookings/new`
- Row click → `/admin/bookings/[id]`
- Bulk actions: "Confirm Selected", "Cancel Selected" (checkboxes on rows)

**Booking Detail Page**
```
┌────────────────────────────────────────────────┐
│  Booking #VSS-20260501-0042                    │
│  Status: [Confirmed ▼]   [Confirm] [Cancel]   │
├────────────────────────────────────────────────┤
│  Customer: Kavinda P. · +94 77 123 4567        │
│  Vehicle:  Toyota Camry · CMB-1234 · 2021     │
│  Services: Oil Change (60min), Tyre Rot.(30min)│
│  Total:    90 minutes                          │
├────────────────────────────────────────────────┤
│  Bay:  [Bay 2 ▼]  [Assign]                    │
│  Staff: [+ Add Staff]                          │
│         Nimal K. [×]                           │
│         Kamal S. [×]                           │
├────────────────────────────────────────────────┤
│  Progress:  [ProgressTimeline]                 │
└────────────────────────────────────────────────┘
```

**Manual Walk-in Booking Form**
- Customer search/create: search existing customers by name/phone; or "Create New Customer" inline modal
- Vehicle select: once customer is chosen, show their vehicles; or "Add Vehicle" inline
- Service multi-select (same as wizard Step 2)
- Date + slot picker (same as wizard Step 3 — fetches availability)
- Bay assignment: select from available bays for the slot
- Submit → `POST /bookings` with `createdById: adminUserId`

### Out of Scope

- Booking rescheduling UI (API exists; UI deferred to v1.1)
- Bulk reassignment of bookings from a closed bay (future — must be done one by one in v1.0)
- Booking approval workflow (bookings are self-confirmed in the wizard; admin confirms pending ones here)

---

## User Stories

**FE-09-S1:** As an admin or manager, I can see all bookings in a filterable, paginated table so I can find any booking quickly by date, status, customer, or bay.

**FE-09-S2:** As an admin or manager, I can filter the bookings list by date range, status, and bay so I can focus on the bookings relevant to my current task (e.g. all unassigned bookings for today).

**FE-09-S3:** As an admin or manager, I can open a booking's detail page and assign a bay by selecting from a dropdown of available bays for that time slot, so the physical allocation is recorded.

**FE-09-S4:** As an admin or manager, I can assign one or more staff members to a booking from a list of staff who are free during that slot, so I am only shown valid assignment options.

**FE-09-S5:** As an admin or manager, I can remove a staff assignment from a booking (e.g. if the staff member calls in sick) and assign a replacement.

**FE-09-S6:** As an admin or manager, I can confirm a pending booking so the customer receives their confirmation notification.

**FE-09-S7:** As an admin or manager, I can cancel any booking with a reason, regardless of cancellation window, so I can handle exceptional circumstances.

**FE-09-S8:** As an admin or manager, I can manually create a booking for a walk-in customer — searching for an existing customer or creating a new one inline — so walk-ins are tracked in the system just like online bookings.

**FE-09-S9:** As an admin or manager, the bookings list URL reflects my current filters so I can share a link to a specific filtered view with my colleague.

---

## Acceptance Criteria

- [ ] Bookings list page renders with `DataTable`; default sort: `bookingDate` descending, then `slotStart` ascending
- [ ] Filter panel: date range picker updates `?from=` and `?to=` URL params; status multi-select updates `?status=`; bay select updates `?bayId=`; search updates `?search=`; all filters persist on page reload
- [ ] Each filter change triggers a new `useAllBookings` query with the updated params; loading state shown with skeleton rows
- [ ] "Assign Bay" dropdown on booking detail shows only bays that are `active` and not already booked for that slot; selecting a bay and clicking "Assign" calls `assignBayAction`
- [ ] After bay assignment, the booking detail refreshes and the bay name appears; the bay board (FE-08) also reflects the assignment within 30s
- [ ] "Add Staff" on booking detail opens a multi-select dropdown populated by `useFreeStaff(date, slotStart, slotEnd)`; only staff available for the booking's slot are shown
- [ ] After staff assignment, each assigned staff name appears as a removable chip `[Nimal K. ×]`; clicking `×` triggers `removeAssignmentAction`
- [ ] "Confirm" button calls `confirmBookingAction`; booking status badge updates to `confirmed`; a Sonner toast confirms success
- [ ] "Cancel" button opens a `ConfirmDialog` with a reason textarea; submitting calls `cancelBookingAction` and status badge flips to `cancelled`
- [ ] Manual booking creation: customer search field queries `/customers?search=` with 300ms debounce; selecting a customer loads their vehicles
- [ ] Manual booking form validates: customer selected, vehicle selected, at least one service, date and slot selected, bay selected
- [ ] Submitting the manual booking form calls `POST /bookings` with `createdById: adminId`; on success redirects to the new booking's detail page
- [ ] "Create New Customer" inline button opens a `Dialog` with a minimal customer create form (name, email, phone); on success the new customer is selected in the search field
- [ ] Bulk "Confirm Selected" on the bookings list calls `confirmBookingAction` for each selected booking sequentially; progress indicator shown
- [ ] Pagination: `?page=` and `?perPage=` URL params; default 20 per page

---

## Technical Notes

- URL-synced filters use Next.js `useSearchParams()` + `useRouter().push()` — no external library needed
- Debounced customer search: `useDeferredValue(searchTerm)` from React 19 + TanStack Query `enabled: debouncedSearch.length >= 2`
- `useFreeStaff` query key includes `[date, slotStart, slotEnd]` — it re-fetches when a different booking is opened
- `assignBayAction` uses optimistic update: the bay select immediately shows the new bay name while the server confirms
- Bulk confirm: `Promise.allSettled` on an array of `confirmBookingAction` calls — shows partial success/failure results in a summary toast

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `useAssignBay` — optimistic update, error revert
- Unit tests: `StaffAssignDropdown` — renders free staff, handles selection, shows chips
- Integration test: assign bay → assert booking detail shows bay name → assert bay board (mocked) reflects change
- Playwright E2E: admin creates a manual walk-in booking for an existing customer
- Playwright E2E: admin assigns bay and staff to a confirmed booking
