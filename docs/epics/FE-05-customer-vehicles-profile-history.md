# FE-05 — Customer Portal: Vehicle Management, Profile & Service History

| Field | Detail |
|-------|--------|
| Epic ID | FE-05 |
| Title | Customer Portal — Vehicle Management, Profile & Service History |
| Priority | High |
| Depends On | FE-01, FE-02, FE-03 |
| Blocks | FE-04 (booking wizard Step 1 pulls vehicle list) |
| Estimated Effort | Medium |

---

## Summary

Build the customer's vehicle management pages, profile editing, and full service history view. These are the supporting pages that complete the customer portal — vehicles are the prerequisite to booking, the profile keeps contact data accurate, and service history is the long-term value the station provides to repeat customers.

---

## Business Value

- Customers who can self-manage their vehicles are less dependent on front-desk staff — reducing admin overhead
- Accurate customer profiles (phone, SMS opt-in) power the notification system (BE-10)
- Service history is a key retention tool: customers who can see their vehicle's full maintenance record stay loyal and are easier to upsell

---

## Scope

### In Scope

**Pages**
- `app/(customer)/vehicles/page.tsx` — list of registered vehicles (RSC + Suspense)
- `app/(customer)/history/page.tsx` — full service history across all vehicles (`'use cache'` RSC, invalidated on booking completion)
- `app/(customer)/profile/page.tsx` — profile view + edit form (Client Component)

**Feature Module — `features/vehicles/`**
- `api/vehicles.api.ts` — `listMyVehicles`, `registerVehicle`, `updateVehicle`, `softDeleteVehicle`
- `hooks/useVehicles.ts` — TanStack Query: customer's vehicle list
- `hooks/useRegisterVehicle.ts` — TanStack mutation + Server Action path for form submission
- `actions/vehicle.actions.ts` — `registerVehicleAction`, `updateVehicleAction` (Server Actions using `useActionState`)
- `components/VehicleCard.tsx` — displays vehicle make, model, year, plate, type icon; edit + delete actions
- `components/VehicleForm.tsx` — React Hook Form + Zod; fields: make, model, year, licence plate, vehicle type (select), colour, VIN (optional)
- `components/VehicleTypeIcon.tsx` — car / van / motorcycle icon from Lucide React
- `types/vehicle.types.ts` — `VehicleSchema`, `CreateVehicleSchema`, inferred types

**Feature Module — `features/customers/` (customer-facing slice)**
- `api/customers.api.ts` — `getMyProfile`, `updateMyProfile` (customer-facing endpoints only)
- `hooks/useCurrentCustomer.ts` — TanStack Query: current customer profile
- `actions/profile.actions.ts` — `updateProfileAction` (Server Action)
- `components/ProfileForm.tsx` — React Hook Form fields: full name, phone, address, SMS opt-in toggle
- `types/customer.types.ts` — `CustomerProfileSchema`, inferred types

**Service History**
- `features/vehicles/api/vehicles.api.ts` — `getVehicleHistory(vehicleId)` → `GET /vehicles/:id/history`
- `app/(customer)/history/page.tsx` — `'use cache'` RSC; grouped by vehicle; each entry shows date, services performed, stage timeline summary, technician notes
- `components/ServiceHistoryCard.tsx` — single history entry: date, services, stage summary

**Vehicle Delete Confirmation**
- Delete button on `VehicleCard` opens `ConfirmDialog` — "This vehicle has no active bookings and can be removed. This cannot be undone."
- Calls `softDeleteVehicle`; on success invalidates vehicle list
- If vehicle has an active booking: button is disabled with tooltip "Cannot remove a vehicle with an active booking"

### Out of Scope

- Vehicle image upload (future)
- Vehicle insurance/registration document upload (future)
- Sharing service history with a third party (future)
- Odometer / mileage tracking (future)

---

## User Stories

**FE-05-S1:** As a customer, I can see all my registered vehicles on one page with their make, model, year, and licence plate, so I can quickly verify which vehicles are in the system.

**FE-05-S2:** As a customer, I can register a new vehicle by filling in a form (make, model, year, licence plate, type, colour, optional VIN), so I can book services for it.

**FE-05-S3:** As a customer, I see an inline error if my licence plate is already registered to another account, so I can contact support if there's a discrepancy.

**FE-05-S4:** As a customer, I can edit my vehicle's details (e.g. correct the year or update the colour), so the record is always accurate.

**FE-05-S5:** As a customer, I can remove a vehicle that I no longer own, so my vehicle list stays relevant.

**FE-05-S6:** As a customer, I cannot remove a vehicle that has an active or upcoming booking — the delete button is disabled with an explanation, so I don't accidentally break an in-progress service.

**FE-05-S7:** As a customer, I can view my full service history across all my vehicles, sorted by most recent, so I have a digital record of every service performed at the station.

**FE-05-S8:** As a customer, I can view my profile details and update my name, phone number, address, and SMS opt-in preference, so my contact information stays current.

---

## Acceptance Criteria

- [ ] `GET /customer/vehicles` renders the vehicle list with a "Register a Vehicle" button; shows an empty state illustration if no vehicles are registered
- [ ] `VehicleForm` validates: `year` between 1900 and current year + 1; `licensePlate` non-empty with alphanumeric chars; `vehicleType` one of `car | van | motorcycle`; all required fields present
- [ ] Submitting `VehicleForm` calls `registerVehicleAction` Server Action; on success shows Sonner toast "Vehicle registered" and the new vehicle appears in the list
- [ ] `409 PLATE_ALREADY_EXISTS` from the backend shows a field-level error on the licence plate input: "This plate is already registered"
- [ ] Delete button on a vehicle with an active booking renders as `disabled` with a `Tooltip` explaining why
- [ ] Delete button on a vehicle without active bookings opens `ConfirmDialog`; confirming calls `softDeleteVehicle`; vehicle disappears from list with optimistic removal
- [ ] `GET /customer/history` renders service history grouped by vehicle; each entry shows date, list of services, and stage progression; empty state shown if no history
- [ ] History page is a `'use cache'` RSC with `cacheTag('customer-history-{userId}')` — fresh data loads without a spinner after the initial render
- [ ] `ProfileForm` loads current profile data as default values from `useCurrentCustomer` query
- [ ] Submitting `ProfileForm` calls `updateProfileAction`; on success shows toast "Profile updated"; query is invalidated so the displayed data refreshes
- [ ] SMS opt-in toggle is a clearly labelled checkbox with a helper text explaining what it enables
- [ ] All forms accessible: labels, error associations (`aria-describedby`), keyboard navigation

---

## Technical Notes

- `registerVehicleAction` and `updateVehicleAction` are Server Actions — they use `getCurrentUserFromCookie()` to get `customerId`, call the backend API with the customer's access token, then call `revalidateTag` on success
- `VehicleForm` is used for both registration and editing; the `vehicleId` prop determines whether it calls `registerVehicleAction` or `updateVehicleAction`
- Service history page uses `cacheTag('customer-history-{userId}')` — this tag is invalidated by the backend via `revalidateTag` when a booking reaches `completed` status (coordinated with the backend team)
- `VehicleTypeIcon` maps `car → CarIcon`, `van → TruckIcon`, `motorcycle → BikeIcon` from `lucide-react`
- Vehicle soft-delete check: `useVehicles` returns a `hasActiveBooking: boolean` field per vehicle — this comes from the API response, not a separate query, to avoid N+1 fetches

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `VehicleForm` — valid submission, licence plate validation, year range validation
- Unit tests: `registerVehicleAction` — mock fetch; happy path, duplicate plate error
- Integration test: register vehicle → appears in list → edit → history page shows service entry after a completed booking
- Playwright E2E: customer registers a new vehicle, edits it, and views history
