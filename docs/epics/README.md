# Epics Index — Vehicle Service Station

---

## Frontend Epics

| Epic | Title | Priority | Effort | Depends On |
|------|-------|----------|--------|------------|
| [FE-01](./FE-01-project-foundation.md) | Project Foundation & Setup | Critical | Large | — |
| [FE-02](./FE-02-authentication.md) | Authentication & Session Management | Critical | Medium | FE-01 |
| [FE-03](./FE-03-api-layer-and-state.md) | API Layer, State & Query Infrastructure | Critical | Medium | FE-01 |
| [FE-04](./FE-04-booking-wizard.md) | Booking Wizard (Customer) | High | Large | FE-01, FE-02, FE-03 |
| [FE-05](./FE-05-customer-portal.md) | Customer Portal — Profile & Vehicles | High | Medium | FE-01, FE-02, FE-03 |
| [FE-06](./FE-06-service-progress.md) | Real-Time Service Progress Tracker | High | Medium | FE-01, FE-02, FE-03 |
| [FE-07](./FE-07-staff-portal.md) | Staff Portal — Jobs & Availability | High | Large | FE-01, FE-02, FE-03 |
| [FE-08](./FE-08-admin-dashboard-and-bays.md) | Admin Portal — Live Dashboard & Bay Management | High | Large | FE-01, FE-02, FE-03 |
| [FE-09](./FE-09-admin-booking-and-assignments.md) | Admin Portal — Booking & Assignment Management | High | Large | FE-01, FE-02, FE-03, FE-08 |
| [FE-10](./FE-10-admin-people-management.md) | Admin Portal — People Management (Staff & Customers) | Medium | Medium | FE-01, FE-02, FE-03 |
| [FE-11](./FE-11-admin-service-catalogue-and-reports.md) | Admin Portal — Service Catalogue & Reports | Medium | Medium | FE-01, FE-02, FE-03 |
| [FE-12](./FE-12-component-library-performance-testing.md) | Component Library, Performance & Testing | Medium | Large | FE-01 |

## Suggested Frontend Delivery Order

```
Sprint 1:  FE-01 → FE-02 → FE-03            (sequential — each depends on prior)
Sprint 2:  FE-04 + FE-05 + FE-12            (parallelisable; FE-12 starts alongside feature work)
Sprint 3:  FE-06 + FE-07 + FE-08            (parallelisable; FE-06 requires BE-09 SSE ready)
Sprint 4:  FE-09 + FE-10 + FE-11            (parallelisable; admin operational screens)
```

---

## Backend Epics

| Epic | Title | Priority | Effort | Depends On |
|------|-------|----------|--------|------------|
| [BE-01](./BE-01-project-foundation.md) | Project Foundation & Infrastructure Setup | Critical | Large | — |
| [BE-02](./BE-02-authentication-and-authorisation.md) | Authentication & Authorisation | Critical | Large | BE-01 |
| [BE-03](./BE-03-customer-and-vehicle-management.md) | Customer & Vehicle Management | High | Medium | BE-01, BE-02 |
| [BE-04](./BE-04-service-catalogue.md) | Service Catalogue Management | High | Small–Med | BE-01, BE-02 |
| [BE-05](./BE-05-bay-management.md) | Bay Management | High | Medium | BE-01, BE-02 |
| [BE-06](./BE-06-booking-and-slot-management.md) | Booking & Slot Management | Critical | X-Large | BE-01–05 |
| [BE-07](./BE-07-staff-management.md) | Staff Management | High | Medium | BE-01, BE-02 |
| [BE-08](./BE-08-staff-assignment.md) | Staff Assignment | High | Small–Med | BE-02, BE-06, BE-07 |
| [BE-09](./BE-09-service-progress-and-realtime.md) | Service Progress & Real-Time SSE | High | Large | BE-02, BE-06, BE-08 |
| [BE-10](./BE-10-notifications-and-background-jobs.md) | Notifications & Background Jobs | High | Large | BE-06, BE-08, BE-09 |
| [BE-11](./BE-11-dashboard-and-reporting.md) | Dashboard & Reporting | Medium | Medium | BE-06–09 |
| [BE-12](./BE-12-caching-and-performance.md) | Caching & Performance | Medium | Medium | BE-05, BE-06, BE-07 |

## Suggested Delivery Order

```
Sprint 1:  BE-01 → BE-02
Sprint 2:  BE-03 + BE-04 + BE-05  (parallelisable)
Sprint 3:  BE-06 + BE-07           (parallelisable)
Sprint 4:  BE-08 + BE-09
Sprint 5:  BE-10 + BE-11 + BE-12   (parallelisable)
```
