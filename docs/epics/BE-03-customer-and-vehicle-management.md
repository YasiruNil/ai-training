# BE-03 — Customer & Vehicle Management

| Field | Detail |
|-------|--------|
| Epic ID | BE-03 |
| Title | Customer & Vehicle Management |
| Priority | High |
| Depends On | BE-01, BE-02 |
| Blocks | BE-06 (bookings require a vehicle) |
| Estimated Effort | Medium |

---

## Summary

Build the API layer for managing customer profiles and their registered vehicles. Customers manage their own data; administrators and managers can view and manage all customer records. Vehicles carry the service history that staff and admins reference throughout the booking lifecycle.

---

## Business Value

- Enables customers to self-register vehicles — the prerequisite to every booking
- Gives admin/manager full visibility of customer profiles for walk-in and phone bookings
- Vehicle service history is the station's core long-term asset: it enables upselling, recall tracking, and customer retention

---

## Scope

### In Scope

**Customer Profile Endpoints**
- `GET /api/v1/customers/me` — customer views their own profile
- `PUT /api/v1/customers/me` — customer updates profile (name, phone, address, smsOptIn)
- `GET /api/v1/customers` — admin/manager lists all customers (paginated, searchable by name/email/phone)
- `GET /api/v1/customers/:id` — admin/manager views a specific customer
- `POST /api/v1/customers` — admin/manager creates a customer manually (walk-in registration)

**Vehicle Endpoints**
- `GET /api/v1/customers/me/vehicles` — customer lists their own vehicles
- `POST /api/v1/customers/me/vehicles` — customer registers a new vehicle
- `PUT /api/v1/customers/me/vehicles/:id` — customer updates vehicle details
- `DELETE /api/v1/customers/me/vehicles/:id` — customer soft-deletes a vehicle (`isActive = false`)
- `GET /api/v1/vehicles/:id/history` — customer (own vehicle) or admin views full service history

**Domain & Application Layer**
- `Customer` entity with `userId`, `address`, `smsOptIn`
- `Vehicle` entity with `make`, `model`, `year`, `licensePlate`, `vehicleType`, `colour`, `vin`, `isActive`
- `VehicleType` value object: `car | van | motorcycle`
- Use cases: `GetCustomerUseCase`, `UpdateCustomerUseCase`, `CreateCustomerUseCase`, `ListCustomersUseCase`
- Use cases: `RegisterVehicleUseCase`, `UpdateVehicleUseCase`, `ListVehiclesUseCase`, `GetVehicleHistoryUseCase`
- `ICustomerRepository` and `IVehicleRepository` ports
- `PrismaCustomerRepository` and `PrismaVehicleRepository` implementations

### Out of Scope

- Customer loyalty / rewards (future version)
- Vehicle image upload (future version)
- Integration with external vehicle lookup (future version)

---

## User Stories

**BE-03-S1:** As a customer, I can view my profile details (name, email, phone, address) so I can confirm my information is correct.

**BE-03-S2:** As a customer, I can update my profile details so my contact information stays current.

**BE-03-S3:** As a customer, I can register a new vehicle under my profile (make, model, year, licence plate, type, colour, optional VIN) so I can book services for it.

**BE-03-S4:** As a customer, I can view all vehicles registered to my account so I can select the correct one when booking.

**BE-03-S5:** As a customer, I can update my vehicle's details (e.g. correcting the licence plate) so the service station always has accurate records.

**BE-03-S6:** As a customer, I can view the full service history of my vehicle (dates, services performed, technician notes) so I have a digital record of all work done.

**BE-03-S7:** As an admin or manager, I can search and list all customers by name, email, or phone so I can quickly assist walk-in or phone customers.

**BE-03-S8:** As an admin or manager, I can create a customer profile manually so that walk-in customers can be registered without going through the self-registration flow.

**BE-03-S9:** As an admin, I can view any customer's full vehicle and service history so I can resolve billing queries and service disputes.

---

## Acceptance Criteria

- [ ] `GET /customers/me` returns the authenticated customer's profile with their vehicle count
- [ ] `PUT /customers/me` updates permitted fields; email cannot be changed (immutable after registration)
- [ ] `POST /customers/me/vehicles` validates: `year` between 1900 and current year+1; `licensePlate` unique across all vehicles; `vehicleType` is one of `car | van | motorcycle`
- [ ] Duplicate `licensePlate` on registration returns `409 Conflict` with code `PLATE_ALREADY_EXISTS`
- [ ] `DELETE /customers/me/vehicles/:id` soft-deletes (`isActive = false`); vehicle does not appear in future `GET /customers/me/vehicles` responses
- [ ] A vehicle with an active/upcoming booking cannot be soft-deleted until the booking completes or is cancelled
- [ ] `GET /vehicles/:id/history` returns all `ServiceProgressLog` entries for all bookings on that vehicle, sorted by `bookingDate` descending
- [ ] `GET /customers` supports `?search=`, `?page=`, `?perPage=` query parameters; returns `meta.total`
- [ ] A customer cannot access another customer's profile or vehicles (returns `403`)
- [ ] All inputs validated via Zod schemas at the route layer before use cases are called
- [ ] Soft-deleted vehicles (`isActive: false`) are excluded from booking slot selection

---

## Technical Notes

- `GET /vehicles/:id/history` joins `Booking → BookingServiceItem → ServiceType` and `Booking → ServiceProgressLog` — eager load via Prisma `include`
- Customer search uses `Prisma.findMany` with `where: { OR: [{ email: { contains: q } }, { fullName: { contains: q } }, { phone: { contains: q } }] }` — add GIN index on `email`, `fullName` if search becomes slow
- `ListCustomersUseCase` accepts a `CustomerFilter` input DTO — no raw query strings ever enter the domain
- Vehicle soft-delete check: `IBookingRepository.hasActiveBookingForVehicle(vehicleId)` — this is an application-layer cross-entity check via the port interface

---

## Definition of Done

- All acceptance criteria checked
- Unit tests for all use cases with mocked repositories
- Integration tests: register vehicle → duplicate plate → expect `409`; view history after a booking
- Customer isolation verified: token of Customer A cannot fetch Customer B's vehicles
