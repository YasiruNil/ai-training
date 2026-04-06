# BE-04 — Service Catalogue Management

| Field | Detail |
|-------|--------|
| Epic ID | BE-04 |
| Title | Service Catalogue Management |
| Priority | High |
| Depends On | BE-01, BE-02 |
| Blocks | BE-06 (bookings reference service types) |
| Estimated Effort | Small–Medium |

---

## Summary

Build the CRUD API for managing service types — the catalogue of work the station offers (e.g. Oil Change, Full Service, Tyre Rotation, Brake Inspection). Admins maintain the catalogue; customers and staff reference it when booking or viewing jobs. The service type's `estimatedDurationMins` drives slot length calculations.

---

## Business Value

The service catalogue is the commercial core of the platform:
- It determines what can be booked and for how long
- Estimated durations directly affect bay utilisation and slot availability
- Accurate pricing gives the admin financial reporting capability
- Filtering by `applicableVehicleTypes` prevents customers from booking car services for motorcycles

---

## Scope

### In Scope

**Service Type Endpoints**
- `GET /api/v1/services` — list all active service types (public, used in booking wizard)
- `GET /api/v1/services/all` — list all service types including inactive (admin/manager only)
- `GET /api/v1/services/:id` — get a specific service type
- `POST /api/v1/services` — create a new service type (admin only)
- `PUT /api/v1/services/:id` — update a service type (admin only)
- `PATCH /api/v1/services/:id/deactivate` — soft-deactivate a service type (admin only)
- `PATCH /api/v1/services/:id/activate` — reactivate a service type (admin only)

**Duration Calculation**
- When a booking selects multiple services, the system sums `estimatedDurationMins` of all selected service types to compute total slot length
- `GetTotalDurationUseCase` or equivalent helper used by `GetAvailableSlotsUseCase` (BE-06)

**Domain & Application Layer**
- `ServiceType` entity: `id`, `name`, `description`, `estimatedDurationMins`, `basePrice`, `applicableVehicleTypes[]`, `isActive`
- `IServiceTypeRepository` port
- Use cases: `CreateServiceTypeUseCase`, `UpdateServiceTypeUseCase`, `ListServiceTypesUseCase`, `GetServiceTypeUseCase`, `ToggleServiceTypeUseCase`
- `PrismaServiceTypeRepository` implementation

### Out of Scope

- Dynamic pricing / promotions (future)
- Service bundles / packages (future)
- Customer-facing service reviews or ratings (future)
- Inventory / parts linking (out of scope per PRD)

---

## User Stories

**BE-04-S1:** As a customer using the booking wizard, I can see a list of all active service types with names, descriptions, estimated durations, and prices so I can make an informed choice.

**BE-04-S2:** As a customer, the booking wizard only shows me services applicable to my selected vehicle type so I cannot accidentally book a service that doesn't apply to my vehicle.

**BE-04-S3:** As an admin, I can create a new service type with all required fields so the station can offer new services without a developer making changes.

**BE-04-S4:** As an admin, I can update an existing service type's duration, price, or description so records remain accurate as the business evolves.

**BE-04-S5:** As an admin, I can deactivate a service type so it no longer appears for new bookings, without deleting the historical records of past bookings that included it.

**BE-04-S6:** As an admin, I can reactivate a service type so it becomes bookable again if the station resumes offering it.

**BE-04-S7:** As the system, when a customer selects multiple services for a booking, I automatically calculate the total estimated slot duration by summing each service's `estimatedDurationMins`.

---

## Acceptance Criteria

- [ ] `GET /services` returns only `isActive: true` service types; unauthenticated access is allowed (public endpoint for booking wizard)
- [ ] `GET /services?vehicleType=motorcycle` filters results to those with `motorcycle` in `applicableVehicleTypes`
- [ ] `POST /services` validates: `name` unique across all service types; `estimatedDurationMins` ≥ 15; `basePrice` ≥ 0; `applicableVehicleTypes` contains at least one valid type
- [ ] Duplicate service name returns `409 Conflict` with code `SERVICE_NAME_EXISTS`
- [ ] `PATCH /services/:id/deactivate` sets `isActive = false`; service no longer appears in `GET /services` but remains in booking history
- [ ] Deactivating a service type does not affect existing bookings that include it
- [ ] `PUT /services/:id` updating `estimatedDurationMins` does not retroactively change existing booking slot times
- [ ] Total duration calculation: selecting Oil Change (60 min) + Tyre Rotation (30 min) returns `totalDurationMins: 90`
- [ ] Service cache (`serviceTypes:active`) invalidated in Redis on create, update, activate, or deactivate (see BE-12)
- [ ] Only users with role `admin` can create, update, or toggle service types; any other role returns `403`

---

## Technical Notes

- `GET /services` is the only endpoint in the system that is truly public (no auth required) — it feeds the booking wizard before a customer logs in. Mark route with `{ config: { public: true } }`
- Service type list cached at `serviceTypes:active` with 600s TTL (see BE-12 for caching strategy)
- `applicableVehicleTypes` stored as `String[]` in PostgreSQL (Prisma `String[]` maps to `text[]`)
- `basePrice` uses `Decimal @db.Decimal(10,2)` — never use floating point for currency

---

## Definition of Done

- All acceptance criteria checked
- Unit tests for all use cases
- Integration test: create → deactivate → verify not in public list → reactivate → verify returns in public list
- Cache invalidation verified: after update, stale cached data is not returned
