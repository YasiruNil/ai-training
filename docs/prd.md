# Product Requirements Document (PRD)
## Vehicle Service Station Management Application

| Field        | Detail                          |
|--------------|---------------------------------|
| Version      | 1.0                             |
| Status       | Draft                           |
| Author       | Business Analysis Team          |
| Date         | 2026-04-05                      |
| Last Updated | 2026-04-05 (v1.1 — Bay Management added) |

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Goals & Success Metrics](#3-goals--success-metrics)
4. [Stakeholders](#4-stakeholders)
5. [User Personas](#5-user-personas)
6. [Scope](#6-scope)
7. [Functional Requirements](#7-functional-requirements)
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [User Stories](#9-user-stories)
10. [System Workflows](#10-system-workflows)
11. [Data Requirements](#11-data-requirements)
12. [UI/UX Considerations](#12-uiux-considerations)
13. [Assumptions & Constraints](#13-assumptions--constraints)
14. [Risks & Mitigations](#14-risks--mitigations)
15. [Open Questions](#15-open-questions)
16. [Glossary](#16-glossary)

---

## 1. Executive Summary

This document defines the product requirements for a **Vehicle Service Station Management Application** — a full-stack digital platform that enables a vehicle service station to manage customer registrations, staff assignments, service scheduling, real-time progress tracking, and pre-bookings.

The application will serve three primary user groups: **customers** (vehicle owners), **service staff** (mechanics/technicians), and **station administrators** (managers). The goal is to eliminate manual scheduling friction, give customers transparency into their service status, and give the station manager full operational visibility.

---

## 2. Problem Statement

### Current Pain Points

| Pain Point                             | Impact                                              |
|----------------------------------------|-----------------------------------------------------|
| Manual booking via phone/walk-in       | Double-bookings, lost appointments, poor UX         |
| No customer self-service portal        | High front-desk call volume                         |
| No real-time service progress updates  | Customers call repeatedly for status                |
| Staff scheduling done manually         | Inefficient allocation, idle staff or overload      |
| No centralised vehicle history         | Staff lack service context per vehicle              |
| No digital record of past services     | Difficult to audit, upsell, or recall warranties    |

### Opportunity

A unified digital platform will reduce operational overhead, improve customer satisfaction, and increase booking throughput — enabling the station to scale without proportionally increasing administrative staff.

---

## 3. Goals & Success Metrics

### Business Goals

- Reduce manual booking time by **80%** within 3 months of launch.
- Increase customer retention rate by **20%** year-over-year through transparency and reminders.
- Enable staff utilisation reporting to improve scheduling efficiency.

### Key Performance Indicators (KPIs)

| KPI                                     | Target                        |
|-----------------------------------------|-------------------------------|
| Online booking adoption rate            | > 70% of all bookings         |
| Customer self-registration rate         | > 80% of new customers        |
| Average booking confirmation time       | < 2 minutes                   |
| Customer service status enquiry calls   | Reduced by 60%                |
| Staff slot utilisation rate             | > 85% during operating hours  |
| Bay utilisation rate (across 4 bays)   | > 80% during operating hours  |

---

## 4. Stakeholders

| Stakeholder              | Role                                                         | Interest                                          |
|--------------------------|--------------------------------------------------------------|---------------------------------------------------|
| Station Owner/Admin      | Decision maker, system configurator                          | Operational efficiency, revenue, staff management |
| Service Manager          | Day-to-day operations supervisor                             | Scheduling, staff allocation, reporting           |
| Mechanics / Technicians  | Service executors                                            | Clear task assignment, simple status updates      |
| Customers (Vehicle Owners)| End users of the booking & tracking portal                  | Easy booking, real-time updates, service history  |
| Receptionist (optional)  | Handles walk-ins and phone bookings on behalf of customers   | Quick lookup, manual booking capability           |
| Development Team         | Builders and maintainers of the system                       | Clear, testable requirements                      |

---

## 5. User Personas

### Persona 1 — Kavinda (Customer)
- **Age:** 34 | **Vehicle:** Sedan + Motorcycle
- **Goal:** Book a full service for his car without calling the station; track when it's ready.
- **Frustration:** Has to call multiple times to check if his car is ready.
- **Tech comfort:** High — uses smartphone apps daily.

### Persona 2 — Nimal (Mechanic / Technician)
- **Age:** 28 | **Experience:** 5 years
- **Goal:** See his assigned jobs for the day clearly; update job status easily.
- **Frustration:** Overlapping assignments, unclear priorities.
- **Tech comfort:** Medium — comfortable with basic mobile/web interfaces.

### Persona 3 — Suresh (Station Manager / Admin)
- **Age:** 45 | **Role:** Manages 8 staff and ~20 bookings/day
- **Goal:** Assign jobs efficiently based on staff availability; generate daily reports.
- **Frustration:** No visibility into which staff are idle; manual scheduling spreadsheets.
- **Tech comfort:** Medium — uses basic office software.

---

## 6. Scope

### In Scope (Version 1.0)

- Customer self-registration with vehicle information
- Pre-booking / slot booking system for services
- Staff management and availability slot tracking
- Admin assignment of staff to service jobs
- **Bay management** — tracking and allocation of 4 physical service bays
- Real-time service progress tracking for customers
- Service history per vehicle and customer
- Notification system (email / SMS) for bookings and status updates
- Admin dashboard with operational overview
- Role-based access control (Admin, Staff, Customer)

### Out of Scope (Future Versions)

- Online payment gateway integration
- Mobile native application (iOS/Android)
- Inventory / spare parts management
- Payroll and HR management
- Third-party accounting system integration
- Customer loyalty / rewards programme
- Multi-branch support

---

## 7. Functional Requirements

### 7.1 User Authentication & Registration

| ID    | Requirement                                                                                          | Priority |
|-------|------------------------------------------------------------------------------------------------------|----------|
| AUTH-01 | The system shall allow customers to self-register using email or mobile number.                    | Must     |
| AUTH-02 | The system shall support login via email/password with password reset via email.                   | Must     |
| AUTH-03 | The system shall enforce role-based access: Admin, Manager, Staff, Customer.                       | Must     |
| AUTH-04 | Admin users shall be able to create, deactivate, and manage staff accounts.                        | Must     |
| AUTH-05 | The system shall support session management with configurable timeout.                             | Should   |
| AUTH-06 | The system shall log all login and sensitive action events for audit purposes.                     | Should   |

---

### 7.2 Customer Management

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| CUST-01 | Customers shall be able to register a profile with: full name, email, phone number, address.        | Must     |
| CUST-02 | Customers shall be able to register one or more vehicles under their profile.                       | Must     |
| CUST-03 | Each vehicle registration shall capture: make, model, year, license plate, vehicle type (car/van/motorcycle), colour, and optional VIN. | Must |
| CUST-04 | Customers shall be able to update their profile and vehicle information.                            | Must     |
| CUST-05 | Admin/Manager shall be able to search, view, and manage all customer profiles.                     | Must     |
| CUST-06 | Customers shall be able to view their full service history per vehicle.                            | Must     |
| CUST-07 | Admin shall be able to add customers manually (for walk-in / phone registrations).                 | Should   |

---

### 7.3 Service Catalogue

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| SVC-01  | Admin shall be able to define a catalogue of service types (e.g., Oil Change, Full Service, Tyre Rotation, Brake Inspection). | Must |
| SVC-02  | Each service type shall have: name, description, estimated duration, applicable vehicle types, and base price. | Must |
| SVC-03  | Admin shall be able to activate, deactivate, or update service types.                              | Must     |
| SVC-04  | A single booking may include multiple service types for one vehicle.                               | Should   |
| SVC-05  | The system shall automatically calculate total estimated duration when multiple services are selected. | Should |

---

### 7.4 Booking & Slot Management

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| BOOK-01 | Customers shall be able to pre-book a service slot by selecting: vehicle, service type(s), preferred date, and preferred time slot. | Must |
| BOOK-02 | The system shall display only available time slots based on current bookings and station capacity.  | Must     |
| BOOK-03 | Admin shall be able to configure station operating hours and the number of concurrent service bays. | Must     |
| BOOK-04 | Bookings shall have statuses: Pending, Confirmed, In Progress, Completed, Cancelled.               | Must     |
| BOOK-05 | Customers shall be able to cancel a booking up to a configurable number of hours before the appointment. | Must |
| BOOK-06 | Customers shall be able to reschedule a booking, subject to slot availability.                     | Should   |
| BOOK-07 | Admin/Manager shall be able to manually create or override bookings (e.g., for walk-ins).          | Must     |
| BOOK-08 | The system shall send a booking confirmation notification (email/SMS) immediately upon booking.    | Must     |
| BOOK-09 | The system shall send a reminder notification 24 hours before the scheduled appointment.           | Should   |
| BOOK-10 | The system shall prevent double-booking of the same time slot beyond bay capacity.                 | Must     |

---

### 7.5 Bay Management

> The station has **4 physical service bays**. Each bay can handle one vehicle at a time. Bay allocation is a core part of scheduling and capacity control.

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| BAY-01  | The system shall maintain a register of all 4 service bays, each with a unique name/number (e.g., Bay 1 – Bay 4). | Must |
| BAY-02  | Admin shall be able to set the status of each bay: Active, Under Maintenance, or Closed.            | Must     |
| BAY-03  | Each confirmed booking shall be assigned to a specific available bay at the time of scheduling.     | Must     |
| BAY-04  | The system shall prevent assigning more than one vehicle to the same bay at the same time slot.     | Must     |
| BAY-05  | The slot availability check shall factor in bay occupancy — a time slot is only available if at least one bay is free. | Must |
| BAY-06  | Admin/Manager shall be able to view a real-time bay status board showing: bay number, current vehicle, assigned staff, service stage, and estimated completion time. | Must |
| BAY-07  | Admin shall be able to reassign a booking to a different bay if needed (e.g., due to maintenance). | Must     |
| BAY-08  | The system shall display a visual bay layout on the admin dashboard (e.g., 4-slot grid: Occupied / Free / Maintenance). | Should |
| BAY-09  | When a bay is set to "Under Maintenance" or "Closed", the system shall automatically block that bay from new bookings. | Must |
| BAY-10  | The system shall log bay assignment history per booking for audit and reporting purposes.           | Should   |

---

### 7.6 Staff Management & Availability

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| STAFF-01 | Admin shall be able to create and manage staff profiles: name, contact, specialisation, vehicle types they service. | Must |
| STAFF-02 | Staff shall have a weekly schedule/availability configuration.                                     | Must     |
| STAFF-03 | The system shall display each staff member's free slots for any given day/time.                   | Must     |
| STAFF-04 | Staff shall be able to mark themselves as unavailable (e.g., leave, break).                       | Should   |
| STAFF-05 | Admin/Manager shall be able to view a consolidated staff availability calendar.                   | Must     |
| STAFF-06 | The system shall track how many active assignments a staff member currently has.                   | Must     |

---

### 7.7 Staff Assignment to Services

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| ASGN-01 | Admin/Manager shall be able to assign one or more staff members to a confirmed booking.            | Must     |
| ASGN-02 | The system shall only suggest/allow assignment of staff who are free during the booking's time slot. | Must    |
| ASGN-03 | The system shall optionally filter assignable staff by vehicle type specialisation.                | Should   |
| ASGN-04 | Assigned staff shall receive a notification upon assignment.                                       | Should   |
| ASGN-05 | Staff shall be able to view their assigned jobs for the current day and upcoming days.             | Must     |
| ASGN-06 | Admin shall be able to reassign a job to a different staff member.                                | Must     |

---

### 7.8 Service Progress Tracking

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| PROG-01 | Each service shall progress through defined stages: Booked → Checked In → In Progress → Quality Check → Ready for Pickup → Completed. | Must |
| PROG-02 | Assigned staff shall be able to update the current stage of a service job.                        | Must     |
| PROG-03 | Customers shall be able to view the real-time status of their active service from their portal.   | Must     |
| PROG-04 | The system shall send the customer a notification when the service status changes to "Ready for Pickup." | Must |
| PROG-05 | Admin/Manager shall see all active services and their current stages on a live dashboard.          | Must     |
| PROG-06 | The system shall record timestamps for each stage transition for audit and reporting purposes.     | Should   |
| PROG-07 | Staff shall be able to add notes or observations at each service stage.                           | Should   |

---

### 7.9 Notifications

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| NOTIF-01 | The system shall support email notifications as the primary notification channel.                 | Must     |
| NOTIF-02 | The system shall support SMS notifications as a secondary channel.                                | Should   |
| NOTIF-03 | Notification triggers: booking confirmed, booking reminder (24h prior), service stage changed, service ready for pickup, booking cancelled. | Must |
| NOTIF-04 | Admin shall be able to configure notification templates.                                          | Should   |
| NOTIF-05 | Customers shall be able to opt in/out of SMS notifications.                                      | Should   |

---

### 7.10 Admin Dashboard & Reporting

| ID      | Requirement                                                                                          | Priority |
|---------|------------------------------------------------------------------------------------------------------|----------|
| RPT-01  | Admin shall have a dashboard showing: today's bookings, active services, staff utilisation, and pending assignments. | Must |
| RPT-02  | Admin shall be able to generate a daily bookings report (date range, service type, staff, status). | Should  |
| RPT-03  | Admin shall be able to view staff performance metrics: jobs completed, average completion time.   | Should   |
| RPT-04  | Admin shall be able to view booking trends (busiest days/times, most popular services).           | Could    |
| RPT-05  | Reports shall be exportable to PDF or CSV format.                                                 | Could    |
| RPT-06  | Admin shall be able to view bay utilisation report: occupancy rate per bay, idle time, peak hours. | Should  |

---

## 8. Non-Functional Requirements

### 8.1 Performance

| ID     | Requirement                                                                                 |
|--------|---------------------------------------------------------------------------------------------|
| NFR-01 | The system shall load any page or screen within **3 seconds** under normal load.            |
| NFR-02 | The booking availability check shall respond within **1 second**.                           |
| NFR-03 | The system shall support at least **200 concurrent users** without performance degradation. |

### 8.2 Security

| ID     | Requirement                                                                                 |
|--------|---------------------------------------------------------------------------------------------|
| NFR-04 | All data transmission shall be encrypted via **HTTPS/TLS**.                                 |
| NFR-05 | Passwords shall be stored using a strong hashing algorithm (e.g., bcrypt).                  |
| NFR-06 | The system shall implement **role-based access control (RBAC)** at API and UI levels.       |
| NFR-07 | Customer personal data shall be handled in compliance with applicable data protection laws. |
| NFR-08 | The system shall implement rate limiting on authentication endpoints to prevent brute-force. |

### 8.3 Availability & Reliability

| ID     | Requirement                                                                                 |
|--------|---------------------------------------------------------------------------------------------|
| NFR-09 | The system shall target **99.5% uptime** during business hours.                             |
| NFR-10 | The system shall implement automated database backups (daily minimum).                     |

### 8.4 Usability

| ID     | Requirement                                                                                 |
|--------|---------------------------------------------------------------------------------------------|
| NFR-11 | The UI shall be responsive and usable on desktop, tablet, and mobile browsers.              |
| NFR-12 | Key customer-facing flows (registration, booking, progress check) shall be completable in under **5 minutes** for a first-time user. |
| NFR-13 | The staff interface shall be optimised for quick status updates — no more than **2 taps/clicks** to update a service stage. |

### 8.5 Scalability

| ID     | Requirement                                                                                 |
|--------|---------------------------------------------------------------------------------------------|
| NFR-14 | The system architecture shall support horizontal scaling to accommodate business growth.    |
| NFR-15 | The system shall be designed to support multi-branch capability in a future version.        |

---

## 9. User Stories

### Customer Stories

```
US-C01: As a customer, I want to register an account with my personal and vehicle details 
        so that the station can identify me and my vehicle.

US-C02: As a customer, I want to browse available service types and their descriptions 
        so that I can choose the right service for my vehicle.

US-C03: As a customer, I want to pre-book a service slot by selecting a date, time, and service 
        so that I don't have to wait as a walk-in.

US-C04: As a customer, I want to receive a booking confirmation by email/SMS 
        so that I have proof of my appointment.

US-C05: As a customer, I want to view the real-time progress of my vehicle's service 
        so that I know when to pick it up without calling the station.

US-C06: As a customer, I want to be notified when my vehicle is ready for pickup 
        so that I can plan accordingly.

US-C07: As a customer, I want to view my full service history per vehicle 
        so that I can track maintenance records.

US-C08: As a customer, I want to cancel or reschedule a booking 
        so that I have flexibility if my plans change.

US-C09: As a customer, I want to register multiple vehicles under my account 
        so that I can manage all my vehicles in one place.
```

### Staff Stories

```
US-S01: As a staff member, I want to see my assigned jobs for today 
        so that I know what to work on and in what order.

US-S02: As a staff member, I want to update the status of a service I'm working on 
        so that the customer and manager can see real-time progress.

US-S03: As a staff member, I want to add notes to a service record 
        so that relevant observations are documented for the customer and admin.

US-S04: As a staff member, I want to see upcoming bookings assigned to me 
        so that I can prepare in advance.
```

### Admin / Manager Stories

```
US-A01: As an admin, I want to view all staff availability in a calendar view 
        so that I can assign jobs to free staff members.

US-A02: As an admin, I want to assign one or more staff to a confirmed booking 
        so that the right technician handles each job.

US-A03: As an admin, I want to view a live dashboard of today's operations 
        so that I can monitor booking and service progress at a glance.

US-A04: As an admin, I want to manage the service catalogue 
        so that I can add, update, or deactivate services as needed.

US-A05: As an admin, I want to configure station operating hours and bay capacity 
        so that the booking system reflects the real capacity of the station.

US-A06: As an admin, I want to manually create bookings for walk-in customers 
        so that all services are tracked digitally regardless of how they were initiated.

US-A07: As an admin, I want to generate daily and weekly operational reports 
        so that I can analyse business performance and staff productivity.

US-A08: As an admin, I want to manage staff profiles and their specialisations 
        so that I can assign jobs matching their skills.

US-A09: As an admin, I want to see a live bay status board showing all 4 bays 
        so that I know which bays are free, occupied, or under maintenance at a glance.

US-A10: As an admin, I want to assign each confirmed booking to one of the 4 bays 
        so that physical space is managed without conflicts.

US-A11: As an admin, I want to mark a bay as "Under Maintenance" 
        so that the booking system automatically stops allocating it until it's restored.
```

---

## 10. System Workflows

### 10.1 Customer Booking Flow

```
[Customer] → Register / Login
    → Select Vehicle
    → Browse Service Catalogue
    → Choose Service Type(s)
    → Select Available Date & Time Slot
    → Confirm Booking
    → [System] Creates Booking (Status: Pending)
    → [System] Sends Confirmation Notification
    → [Admin] Reviews and Confirms Booking (Status: Confirmed)
    → [Admin] Assigns Staff Member(s)
    → [Staff] Receives Assignment Notification
```

### 10.2 Service Execution Flow

```
[Customer Arrives]
    → [Staff/Admin] Updates Status: Checked In
    → [Staff] Begins Work → Updates Status: In Progress
    → [Staff] Completes Work → Updates Status: Quality Check
    → [Admin/Staff] Approves → Updates Status: Ready for Pickup
    → [System] Notifies Customer: "Your vehicle is ready!"
    → [Customer Picks Up Vehicle]
    → [Admin/Staff] Updates Status: Completed
    → [System] Records Service in Vehicle History
```

### 10.3 Bay Allocation Flow

```
[Admin] Confirms a Booking
    → System checks which of the 4 bays are free for the requested time slot
    → Admin selects an available bay (or system auto-assigns)
    → Bay status updated: Occupied (for that time slot)
    → Booking record linked to assigned bay
    → If a bay goes into Maintenance → Admin reassigns affected bookings to another free bay
```

### 10.4 Staff Assignment Flow

```
[Admin] Views Confirmed Bookings (unassigned)
    → Selects a Booking
    → Views Available Staff (filtered by time slot + specialisation)
    → Assigns Staff Member(s)
    → [System] Records Assignment
    → [System] Notifies Staff
    → Booking slot removed from Staff's free slots
```

---

## 11. Data Requirements

### 11.1 Core Entities

**Customer**
- `customer_id`, `full_name`, `email`, `phone`, `address`, `created_at`, `status`

**Vehicle**
- `vehicle_id`, `customer_id` (FK), `make`, `model`, `year`, `license_plate`, `vehicle_type` (car/van/motorcycle), `colour`, `vin` (optional)

**Staff**
- `staff_id`, `full_name`, `email`, `phone`, `role`, `specialisations` (vehicle types), `created_at`, `status`

**Staff Availability**
- `availability_id`, `staff_id` (FK), `day_of_week`, `start_time`, `end_time`, `is_active`

**Service Type**
- `service_id`, `name`, `description`, `estimated_duration_minutes`, `base_price`, `applicable_vehicle_types`, `is_active`

**Service Bay**
- `bay_id`, `bay_name` (e.g., "Bay 1"), `bay_number` (1–4), `status` (Active / Under Maintenance / Closed), `notes`

**Booking**
- `booking_id`, `customer_id` (FK), `vehicle_id` (FK), `bay_id` (FK), `booking_date`, `time_slot_start`, `time_slot_end`, `status`, `notes`, `created_at`

**Booking Service Items**
- `item_id`, `booking_id` (FK), `service_id` (FK)

**Staff Assignment**
- `assignment_id`, `booking_id` (FK), `staff_id` (FK), `assigned_at`, `assigned_by`

**Service Progress Log**
- `log_id`, `booking_id` (FK), `stage`, `updated_by` (FK → staff), `timestamp`, `notes`

**Notification Log**
- `notification_id`, `recipient_id`, `channel` (email/SMS), `type`, `sent_at`, `status`

---

## 12. UI/UX Considerations

### Customer Portal
- Clean, mobile-responsive design
- Booking flow: maximum 4 steps (vehicle → service → slot → confirm)
- Progress tracker: visual step indicator (e.g., 3 of 6 stages complete)
- Dashboard shows: upcoming bookings, active service status, past service history

### Staff Interface
- Simple, task-focused view: "My Jobs Today" as the landing page
- One-tap status update buttons per job
- Colour-coded job priority / urgency indicators

### Admin Dashboard
- **Bay Status Board**: 4-slot visual grid showing each bay's current state — Free (green), Occupied (amber), Maintenance (red) — with vehicle, staff, and estimated completion visible at a glance
- Grid/Kanban view of today's services and their stages
- Staff availability heatmap calendar
- Quick-action buttons: Assign Bay, Assign Staff, Create Booking, View Reports

### General
- Consistent branding with the station's identity
- Accessible design (WCAG 2.1 AA compliance recommended)
- Support for Sinhala/Tamil language localisation (if applicable — marked as future)

---

## 13. Assumptions & Constraints

### Assumptions
*(Items marked with `*` are assumptions made in the absence of confirmed information — to be validated with the station owner)*

| # | Assumption |
|---|------------|
| A1 | * The station operates on a web-based platform accessible via browser (no native mobile app in v1.0) |
| A2 | The station has exactly **4 service bays**, each capable of servicing one vehicle at a time (confirmed by station owner) |
| A3 | * Time slots are fixed intervals (e.g., 1-hour blocks) configurable by admin |
| A4 | * Staff can service multiple vehicle types unless restricted by their profile |
| A5 | * Email is the primary notification channel; SMS is optional and requires a provider integration |
| A6 | * Payment is handled offline (cash/card at station) and not in scope for v1.0 |
| A7 | * The station operates 6–7 days per week; specific hours are configurable |
| A8 | * Internet access is available at the station for staff to use the system |

### Constraints

| # | Constraint |
|---|------------|
| C1 | The system must launch with a web browser interface — no app store publishing required |
| C2 | SMS notification capability depends on a third-party SMS gateway subscription |
| C3 | Payment processing is explicitly excluded from version 1.0 |
| C4 | The system must handle data for at least 3 vehicle types: car, van, motorcycle |

---

## 14. Risks & Mitigations

| Risk                                               | Likelihood | Impact  | Mitigation                                                           |
|----------------------------------------------------|------------|---------|----------------------------------------------------------------------|
| Low customer adoption of self-service portal       | Medium     | High    | UX simplification; receptionist-assisted onboarding for first visit  |
| Staff resistance to digital status updates         | Medium     | High    | Simple 1-click UI; training session before launch                   |
| Overbooking due to race conditions in slot booking | Low        | High    | Implement database-level locking and concurrency control             |
| SMS gateway downtime causing missed notifications  | Low        | Medium  | Email as fallback; graceful degradation with retry queue             |
| Inaccurate staff availability causing bad assignments | Medium   | Medium  | Enforce staff to update their availability; admin override available |
| Data loss due to server failure                    | Low        | High    | Automated daily backups; disaster recovery plan                     |

---

## 15. Open Questions

These items require clarification from the station owner before finalising requirements:

| # | Question                                                                                       | Impact Area         |
|---|------------------------------------------------------------------------------------------------|---------------------|
| ~~Q1~~ | ~~How many service bays does the station have?~~ **Resolved: 4 bays, all run simultaneously.** | Slot capacity logic |
| Q2 | Do staff members specialise in specific vehicle types (e.g., only motorcycles)?               | Assignment logic     |
| Q3 | Should customers be able to book without admin confirmation (auto-confirm)?                   | Booking workflow     |
| Q4 | What is the cancellation policy (hours before appointment)?                                   | Booking rules        |
| Q5 | Are online payments required in version 1.0, or strictly offline?                            | Scope decision       |
| Q6 | Is a mobile app (iOS/Android) required, or is a mobile-responsive web app sufficient?        | Technology choice    |
| Q7 | What languages should the UI support? (English only, or Sinhala/Tamil as well?)              | Localisation         |
| Q8 | How many staff members will use the system concurrently?                                      | Performance sizing   |
| Q9 | What is the preferred SMS gateway provider?                                                   | Notifications        |
| Q10 | Is there an existing customer database that needs to be migrated into the new system?        | Data migration       |

---

## 16. Glossary

| Term              | Definition                                                                                  |
|-------------------|---------------------------------------------------------------------------------------------|
| Booking           | A customer's reservation of a service slot at the station                                   |
| Bay / Service Bay | One of the 4 physical work areas in the station where a vehicle is serviced; each bay handles one vehicle at a time |
| Slot              | A defined block of time available for a booking                                             |
| Assignment        | The action of linking a staff member to a service booking                                   |
| Free Slot         | A time period during which a staff member has no active assignment                          |
| Service Type      | A predefined category of work offered by the station (e.g., Oil Change, Full Service)       |
| Stage             | A defined step in the service execution workflow (e.g., In Progress, Ready for Pickup)      |
| VIN               | Vehicle Identification Number — a unique code identifying a specific vehicle                |
| RBAC              | Role-Based Access Control — restricting system access based on user roles                   |
| Walk-in           | A customer who arrives without a prior booking                                              |

---

*Document ends — Version 1.0 Draft*

*Next step: Review open questions (Section 15) with the station owner and update this PRD before development estimation begins.*
