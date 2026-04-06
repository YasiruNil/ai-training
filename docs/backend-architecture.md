# Backend Architecture Document
## Vehicle Service Station Management Application

| Field         | Detail                                            |
|---------------|---------------------------------------------------|
| Version       | 3.0                                               |
| Status        | Draft                                             |
| Author        | Backend Architecture Team                         |
| Date          | 2026-04-05                                        |
| PRD Reference | [prd.md](./prd.md)                                |
| Stack         | Node.js 22 · TypeScript · Fastify · PostgreSQL · Redis |
| Pattern       | **Clean Architecture** (Robert C. Martin)         |

---

## Table of Contents

1. [Clean Architecture Principles](#1-clean-architecture-principles)
2. [Technology Stack](#2-technology-stack)
3. [System Context Diagram](#3-system-context-diagram)
4. [Clean Architecture Layer Diagram](#4-clean-architecture-layer-diagram)
5. [Layer Responsibilities & Dependency Rule](#5-layer-responsibilities--dependency-rule)
6. [Entity Relationship Diagram](#6-entity-relationship-diagram)
7. [Database Schema](#7-database-schema)
8. [API Design](#8-api-design)
9. [Authentication & Authorisation Flow](#9-authentication--authorisation-flow)
10. [Core Workflow Sequences](#10-core-workflow-sequences)
11. [Background Jobs & Notifications](#11-background-jobs--notifications)
12. [Concurrency & Race Condition Strategy](#12-concurrency--race-condition-strategy)
13. [Caching Strategy](#13-caching-strategy)
14. [Project Directory Structure](#14-project-directory-structure)
15. [Dependency Wiring (Composition Root)](#15-dependency-wiring-composition-root)
16. [Deployment Architecture](#16-deployment-architecture)
17. [Non-Functional Design Decisions](#17-non-functional-design-decisions)
18. [Migration & Seed Strategy](#18-migration--seed-strategy)

---

## 1. Clean Architecture Principles

Clean Architecture organises code into **concentric layers** where the **Dependency Rule** is absolute:

> **Source code dependencies must only point inward. Inner layers know nothing about outer layers.**

| Layer | Knows About | Must NOT Know About |
|---|---|---|
| Domain (Entities) | Itself only | Use Cases, Adapters, Frameworks |
| Application (Use Cases) | Domain only | Fastify, Prisma, Redis, BullMQ |
| Interface Adapters | Application + Domain | Fastify internals, DB drivers |
| Frameworks & Drivers | Everything | (outermost — no rule applies) |

### Why this matters for this project

| Concern | Benefit |
|---|---|
| Business rules (booking conflict, bay status) | Testable as pure TypeScript with no DB or HTTP setup |
| Swap PostgreSQL for another DB | Only Prisma adapter changes — use cases untouched |
| Replace Fastify with Express | Only the route handler layer changes |
| Test use cases in CI | Vitest runs without Docker, without Redis, without migrations |
| Onboarding new developers | Business logic lives in one place: `application/use-cases/` |

### Key Architectural Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Runtime | Node.js 22 LTS | Latest LTS, native `fetch`, improved performance |
| Web Framework | Fastify | 3× faster than Express, built-in schema validation, TypeScript-native |
| ORM | Prisma | Type-safe query builder, auto-generated types, Prisma Migrate |
| Task Queue | BullMQ + Redis | Battle-tested Node.js job queue; replaces Celery |
| Auth | JWT (access + refresh) | Stateless, scalable; `@fastify/jwt` plugin |
| Caching | Redis (ioredis) | Slot availability, session store, rate limiting |
| Real-time | Server-Sent Events (SSE) | Lightweight push for progress updates |
| Validation | Zod | Runtime validation + TypeScript type inference; replaces Pydantic |
| Password hashing | bcryptjs | Pure JS, no native bindings needed |
| Email | Nodemailer | Standard Node.js email library |
| SMS | Twilio SDK | Official Node.js SDK |

---

## 2. Technology Stack

| Clean Architecture Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Frameworks & Drivers** | Node.js | 22 LTS | Runtime |
| **Frameworks & Drivers** | Fastify | 5.x | HTTP server, routing, schema validation |
| **Frameworks & Drivers** | @fastify/jwt | 9.x | JWT signing + verification plugin |
| **Frameworks & Drivers** | @fastify/cors | 9.x | CORS middleware |
| **Frameworks & Drivers** | @fastify/rate-limit | 10.x | Rate limiting |
| **Frameworks & Drivers** | Prisma Client | 5.x | Database access (generated, type-safe) |
| **Frameworks & Drivers** | PostgreSQL | 16 | Primary relational database |
| **Frameworks & Drivers** | ioredis | 5.x | Redis client (cache + BullMQ) |
| **Frameworks & Drivers** | BullMQ | 5.x | Redis-backed job queue |
| **Interface Adapters** | Zod | 3.x | Request/response schema validation |
| **Interface Adapters** | bcryptjs | 2.x | Password hashing |
| **Interface Adapters** | Nodemailer | 6.x | Email delivery |
| **Interface Adapters** | Twilio SDK | 5.x | SMS delivery |
| **Application / Domain** | TypeScript | 5.x (strict) | Type-safe pure business logic |
| **Cross-cutting** | Pino | 9.x | Structured JSON logging (built into Fastify) |
| **Cross-cutting** | Vitest | 2.x | Unit + integration tests |
| **Cross-cutting** | Prisma Migrate | 5.x | Database migrations |
| **Cross-cutting** | Docker + Docker Compose | latest | Containerisation |

---

## 3. System Context Diagram

```mermaid
C4Context
    title System Context — Vehicle Service Station Backend (Node.js)

    Person(customer, "Customer", "Self-registers, pre-books services, tracks vehicle progress")
    Person(staff, "Staff / Technician", "Views assigned jobs, advances service stages")
    Person(admin, "Admin / Manager", "Manages bays, staff, bookings, reports")

    System(backend, "VSS Backend API", "Node.js / Fastify application built on Clean Architecture. All business rules live in framework-independent layers.")

    System_Ext(postgres, "PostgreSQL 16", "Primary relational data store")
    System_Ext(redis, "Redis 7", "Cache, BullMQ broker, token revocation store")
    System_Ext(smtp, "SMTP / SendGrid", "Outbound email notifications")
    System_Ext(twilio, "Twilio SMS", "Outbound SMS notifications")
    System_Ext(frontend, "Frontend SPA", "Next.js 15 — consumes REST API")

    Rel(customer, frontend, "Uses", "HTTPS")
    Rel(staff, frontend, "Uses", "HTTPS")
    Rel(admin, frontend, "Uses", "HTTPS")
    Rel(frontend, backend, "REST / SSE", "HTTPS + JSON")
    Rel(backend, postgres, "Prisma Client", "TCP")
    Rel(backend, redis, "ioredis", "TCP")
    Rel(backend, smtp, "Nodemailer SMTP/TLS", "TCP")
    Rel(backend, twilio, "Twilio REST", "HTTPS")
```

---

## 4. Clean Architecture Layer Diagram

```mermaid
graph TD
    subgraph FW["① Frameworks & Drivers  (outermost)"]
        FA["Fastify\n(HTTP server + plugins)"]
        PR["Prisma Client\n(generated ORM)"]
        RD["ioredis\n(Redis client)"]
        BQ["BullMQ\n(job workers)"]
        PG["PostgreSQL\n(database)"]
        EM["Nodemailer / Twilio\n(email + SMS)"]
    end

    subgraph IA["② Interface Adapters"]
        RT["Fastify Route Handlers\n(controllers)"]
        SC["Zod Schemas\n(request / response DTOs)"]
        RI["Repository Impls\n(Prisma adapters)"]
        CI["Cache Impl\n(ioredis adapter)"]
        NI["Notification Impls\n(Nodemailer + Twilio)"]
        TI["Token Impl\n(@fastify/jwt adapter)"]
    end

    subgraph AP["③ Application Layer\n(Use Cases + Ports)"]
        UC["Use Cases\n(one class per operation)"]
        PO["Ports / Interfaces\n(abstract repository contracts)"]
    end

    subgraph DM["④ Domain  (innermost)"]
        EN["Entities\n(plain TypeScript classes)"]
        VO["Value Objects\n(TimeSlot, BookingStatus…)"]
        DE["Domain Exceptions\n(BookingConflict, BayUnavailable…)"]
        DR["Domain Rules\n(stage transitions, slot overlap)"]
    end

    FW -->|depends on| IA
    IA -->|depends on| AP
    AP -->|depends on| DM

    RI -.->|implements| PO
    CI -.->|implements| PO
    NI -.->|implements| PO
    TI -.->|implements| PO

    style DM fill:#fef3c7,stroke:#d97706
    style AP fill:#dcfce7,stroke:#16a34a
    style IA fill:#dbeafe,stroke:#2563eb
    style FW fill:#f3f4f6,stroke:#6b7280
```

---

## 5. Layer Responsibilities & Dependency Rule

### 5.1 Domain Layer — `src/domain/`

**Zero imports from any Node.js package.** Pure TypeScript.

```typescript
// src/domain/entities/booking.entity.ts
import { TimeSlot } from '../value-objects/time-slot.vo'
import { BookingStatus, VALID_TRANSITIONS } from '../value-objects/booking-status.vo'
import { InvalidStageTransitionError } from '../exceptions/domain.exceptions'

export class Booking {
  constructor(
    public readonly id: string,
    public readonly customerId: string,
    public readonly vehicleId: string,
    public bayId: string | null,
    public readonly timeSlot: TimeSlot,
    public status: BookingStatus,
    public readonly serviceIds: string[],
    public readonly createdAt: Date,
  ) {}

  confirm(): void {
    if (this.status !== BookingStatus.PENDING) {
      throw new InvalidStageTransitionError(
        `Cannot confirm a booking in status "${this.status}"`
      )
    }
    this.status = BookingStatus.CONFIRMED
  }

  canCancel(cutoffHours: number, hoursUntilSlot: number): boolean {
    return hoursUntilSlot >= cutoffHours
  }

  advanceTo(next: BookingStatus): void {
    const allowed = VALID_TRANSITIONS[this.status] ?? []
    if (!allowed.includes(next)) {
      throw new InvalidStageTransitionError(
        `Cannot transition from "${this.status}" to "${next}"`
      )
    }
    this.status = next
  }
}
```

```typescript
// src/domain/value-objects/time-slot.vo.ts
export class TimeSlot {
  constructor(
    public readonly start: string,  // "HH:MM"
    public readonly end: string,
  ) {
    if (end <= start) throw new Error('Slot end must be after start')
  }

  overlaps(other: TimeSlot): boolean {
    return this.start < other.end && other.start < this.end
  }
}
```

```typescript
// src/domain/value-objects/booking-status.vo.ts
export enum BookingStatus {
  PENDING       = 'pending',
  CONFIRMED     = 'confirmed',
  CHECKED_IN    = 'checked_in',
  IN_PROGRESS   = 'in_progress',
  QUALITY_CHECK = 'quality_check',
  READY         = 'ready',
  COMPLETED     = 'completed',
  CANCELLED     = 'cancelled',
}

export const VALID_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.PENDING]:       [BookingStatus.CONFIRMED, BookingStatus.CANCELLED],
  [BookingStatus.CONFIRMED]:     [BookingStatus.CHECKED_IN, BookingStatus.CANCELLED],
  [BookingStatus.CHECKED_IN]:    [BookingStatus.IN_PROGRESS],
  [BookingStatus.IN_PROGRESS]:   [BookingStatus.QUALITY_CHECK],
  [BookingStatus.QUALITY_CHECK]: [BookingStatus.READY],
  [BookingStatus.READY]:         [BookingStatus.COMPLETED],
  [BookingStatus.COMPLETED]:     [],
  [BookingStatus.CANCELLED]:     [],
}
```

---

### 5.2 Application Layer — `src/application/`

Use cases depend only on **domain entities** and **port interfaces**. Never import Prisma, Fastify, or ioredis here.

```typescript
// src/application/ports/booking.repository.port.ts
import { Booking } from '../../domain/entities/booking.entity'
import { TimeSlot } from '../../domain/value-objects/time-slot.vo'

export interface IBookingRepository {
  findById(id: string): Promise<Booking | null>
  findOverlapping(bayId: string, date: string, slot: TimeSlot): Promise<Booking[]>
  findActiveByBayId(bayId: string): Promise<Booking[]>
  save(booking: Booking): Promise<Booking>
  update(booking: Booking): Promise<Booking>
}
```

```typescript
// src/application/ports/notification.service.port.ts
import { Booking } from '../../domain/entities/booking.entity'

export interface INotificationService {
  bookingConfirmed(booking: Booking): Promise<void>
  stageChanged(booking: Booking): Promise<void>
  staffAssigned(bookingId: string, staffIds: string[]): Promise<void>
  bookingCancelled(booking: Booking): Promise<void>
}
```

```typescript
// src/application/use-cases/bookings/create-booking.use-case.ts
import { randomUUID } from 'crypto'
import { Booking } from '../../../domain/entities/booking.entity'
import { TimeSlot } from '../../../domain/value-objects/time-slot.vo'
import { BookingStatus } from '../../../domain/value-objects/booking-status.vo'
import { BookingConflictError, BayUnavailableError } from '../../../domain/exceptions/domain.exceptions'
import { IBookingRepository } from '../../ports/booking.repository.port'
import { IBayRepository } from '../../ports/bay.repository.port'
import { IUnitOfWork } from '../../ports/unit-of-work.port'
import { INotificationService } from '../../ports/notification.service.port'

export interface CreateBookingInput {
  customerId: string
  vehicleId: string
  bayId: string
  serviceIds: string[]
  bookingDate: string
  slotStart: string
  slotEnd: string
  notes?: string
}

export class CreateBookingUseCase {
  constructor(
    private readonly bookingRepo: IBookingRepository,
    private readonly bayRepo: IBayRepository,
    private readonly uow: IUnitOfWork,
    private readonly notifications: INotificationService,
  ) {}

  async execute(input: CreateBookingInput): Promise<Booking> {
    const bay = await this.bayRepo.findById(input.bayId)
    if (!bay || !bay.isAvailable()) {
      throw new BayUnavailableError(`Bay ${input.bayId} is not available`)
    }

    const slot = new TimeSlot(input.slotStart, input.slotEnd)

    const overlapping = await this.bookingRepo.findOverlapping(
      input.bayId,
      input.bookingDate,
      slot,
    )
    if (overlapping.length > 0) {
      throw new BookingConflictError('Requested slot is already occupied')
    }

    const booking = new Booking(
      randomUUID(),
      input.customerId,
      input.vehicleId,
      input.bayId,
      slot,
      BookingStatus.PENDING,
      input.serviceIds,
      new Date(),
    )

    const saved = await this.uow.run(async () => {
      return this.bookingRepo.save(booking)
    })

    await this.notifications.bookingConfirmed(saved)
    return saved
  }
}
```

---

### 5.3 Interface Adapters Layer — `src/adapters/`

Fastify route handlers, Zod schemas, Prisma repository implementations.

```typescript
// src/adapters/api/v1/bookings/bookings.routes.ts
import { FastifyInstance } from 'fastify'
import { CreateBookingSchema, CreateBookingBody } from './bookings.schemas'
import { container } from '../../../infrastructure/container'
import { BookingConflictError, BayUnavailableError } from '../../../domain/exceptions/domain.exceptions'

export async function bookingRoutes(fastify: FastifyInstance) {
  fastify.post<{ Body: CreateBookingBody }>(
    '/',
    { schema: { body: CreateBookingSchema } },
    async (request, reply) => {
      const useCase = container.resolve('CreateBookingUseCase')

      try {
        const booking = await useCase.execute({
          customerId: request.user.sub,
          ...request.body,
        })
        return reply.status(201).send({ data: booking, error: null })
      } catch (err) {
        if (err instanceof BookingConflictError) {
          return reply.status(409).send({ data: null, error: { code: 'BOOKING_CONFLICT', message: err.message } })
        }
        if (err instanceof BayUnavailableError) {
          return reply.status(422).send({ data: null, error: { code: 'BAY_UNAVAILABLE', message: err.message } })
        }
        throw err
      }
    }
  )
}
```

```typescript
// src/adapters/repositories/prisma-booking.repository.ts
import { PrismaClient } from '@prisma/client'
import { IBookingRepository } from '../../application/ports/booking.repository.port'
import { Booking } from '../../domain/entities/booking.entity'
import { TimeSlot } from '../../domain/value-objects/time-slot.vo'
import { BookingStatus } from '../../domain/value-objects/booking-status.vo'

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Booking | null> {
    const row = await this.prisma.booking.findUnique({ where: { id } })
    return row ? this.toDomain(row) : null
  }

  async findOverlapping(bayId: string, date: string, slot: TimeSlot): Promise<Booking[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        bayId,
        bookingDate: date,
        slotStart: { lt: slot.end },
        slotEnd:   { gt: slot.start },
        status: { notIn: ['cancelled', 'completed'] },
      },
    })
    return rows.map(this.toDomain)
  }

  async save(booking: Booking): Promise<Booking> {
    const row = await this.prisma.booking.create({ data: this.fromDomain(booking) })
    return this.toDomain(row)
  }

  async update(booking: Booking): Promise<Booking> {
    const row = await this.prisma.booking.update({
      where: { id: booking.id },
      data:  this.fromDomain(booking),
    })
    return this.toDomain(row)
  }

  async findActiveByBayId(bayId: string): Promise<Booking[]> {
    const rows = await this.prisma.booking.findMany({
      where: {
        bayId,
        status: { notIn: ['cancelled', 'completed'] },
        bookingDate: { gte: new Date().toISOString().split('T')[0] },
      },
    })
    return rows.map(this.toDomain)
  }

  private toDomain(row: any): Booking {
    return new Booking(
      row.id,
      row.customerId,
      row.vehicleId,
      row.bayId,
      new TimeSlot(row.slotStart, row.slotEnd),
      row.status as BookingStatus,
      row.serviceIds ?? [],
      row.createdAt,
    )
  }

  private fromDomain(b: Booking) {
    return {
      id:          b.id,
      customerId:  b.customerId,
      vehicleId:   b.vehicleId,
      bayId:       b.bayId,
      bookingDate: b.timeSlot.start.split('T')[0],
      slotStart:   b.timeSlot.start,
      slotEnd:     b.timeSlot.end,
      status:      b.status,
      createdAt:   b.createdAt,
    }
  }
}
```

---

### 5.4 Frameworks & Drivers Layer — `src/infrastructure/`

Wires Fastify, Prisma, Redis, and BullMQ. No business logic here.

```typescript
// src/infrastructure/fastify/app.ts
import Fastify from 'fastify'
import fjwt from '@fastify/jwt'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import { bookingRoutes } from '../../adapters/api/v1/bookings/bookings.routes'
import { bayRoutes } from '../../adapters/api/v1/bays/bays.routes'
import { authRoutes } from '../../adapters/api/v1/auth/auth.routes'
import { env } from '../config/env'

export async function buildApp() {
  const app = Fastify({ logger: true })  // Pino is built in

  await app.register(cors, { origin: env.ALLOWED_ORIGINS.split(',') })
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' })
  await app.register(fjwt, { secret: env.JWT_SECRET })

  app.addHook('onRequest', async (request) => {
    if (request.routeOptions.config?.public) return
    await request.jwtVerify()
  })

  await app.register(authRoutes,    { prefix: '/api/v1/auth' })
  await app.register(bookingRoutes, { prefix: '/api/v1/bookings' })
  await app.register(bayRoutes,     { prefix: '/api/v1/bays' })
  // ... remaining routes

  return app
}
```

---

## 6. Entity Relationship Diagram

```mermaid
erDiagram
    USERS {
        String id PK "uuid"
        String email UK
        String phone UK
        String passwordHash
        String fullName
        String role "admin|manager|staff|customer"
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }

    CUSTOMERS {
        String id PK
        String userId FK
        String address
        Boolean smsOptIn
        DateTime createdAt
    }

    VEHICLES {
        String id PK
        String customerId FK
        String make
        String model
        Int year
        String licensePlate UK
        String vehicleType "car|van|motorcycle"
        String colour
        String vin
        Boolean isActive
        DateTime createdAt
    }

    STAFF_PROFILES {
        String id PK
        String userId FK
        String[] specialisations
        String notes
        DateTime createdAt
    }

    STAFF_AVAILABILITY {
        String id PK
        String staffId FK
        Int dayOfWeek "0=Mon 6=Sun"
        String startTime
        String endTime
        Boolean isActive
    }

    STAFF_LEAVE {
        String id PK
        String staffId FK
        DateTime leaveDate
        String fromTime
        String toTime
        String reason
        DateTime createdAt
    }

    SERVICE_TYPES {
        String id PK
        String name UK
        String description
        Int estimatedDurationMins
        Decimal basePrice
        String[] applicableVehicleTypes
        Boolean isActive
        DateTime createdAt
    }

    BAYS {
        String id PK
        String name UK "Bay 1..Bay 4"
        Int bayNumber UK "1..4"
        String status "active|maintenance|closed"
        String notes
        DateTime updatedAt
    }

    BOOKINGS {
        String id PK
        String customerId FK
        String vehicleId FK
        String bayId FK
        String bookingDate
        String slotStart
        String slotEnd
        String status
        String notes
        String createdBy FK
        DateTime createdAt
        DateTime updatedAt
    }

    BOOKING_SERVICE_ITEMS {
        String id PK
        String bookingId FK
        String serviceTypeId FK
    }

    STAFF_ASSIGNMENTS {
        String id PK
        String bookingId FK
        String staffId FK
        String assignedBy FK
        DateTime assignedAt
    }

    SERVICE_PROGRESS_LOG {
        String id PK
        String bookingId FK
        String stage
        String updatedBy FK
        String notes
        DateTime timestamp
    }

    NOTIFICATION_LOG {
        String id PK
        String userId FK
        String channel "email|sms"
        String notificationType
        String payload
        String status "pending|sent|failed"
        DateTime sentAt
        DateTime createdAt
    }

    USERS ||--o| CUSTOMERS : "has profile"
    USERS ||--o| STAFF_PROFILES : "has profile"
    CUSTOMERS ||--o{ VEHICLES : "owns"
    CUSTOMERS ||--o{ BOOKINGS : "makes"
    VEHICLES ||--o{ BOOKINGS : "booked for"
    BAYS ||--o{ BOOKINGS : "allocated to"
    BOOKINGS ||--o{ BOOKING_SERVICE_ITEMS : "includes"
    SERVICE_TYPES ||--o{ BOOKING_SERVICE_ITEMS : "referenced by"
    BOOKINGS ||--o{ STAFF_ASSIGNMENTS : "has"
    STAFF_PROFILES ||--o{ STAFF_ASSIGNMENTS : "assigned via"
    STAFF_PROFILES ||--o{ STAFF_AVAILABILITY : "defines"
    STAFF_PROFILES ||--o{ STAFF_LEAVE : "records"
    BOOKINGS ||--o{ SERVICE_PROGRESS_LOG : "tracked by"
    USERS ||--o{ NOTIFICATION_LOG : "receives"
```

---

## 7. Database Schema

### 7.1 Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  admin
  manager
  staff
  customer
}

enum VehicleType {
  car
  van
  motorcycle
}

enum BayStatus {
  active
  maintenance
  closed
}

enum BookingStatus {
  pending
  confirmed
  checked_in
  in_progress
  quality_check
  ready
  completed
  cancelled
}

enum ServiceStage {
  booked
  checked_in
  in_progress
  quality_check
  ready
  completed
}

enum NotifChannel {
  email
  sms
}

enum NotifStatus {
  pending
  sent
  failed
}

model User {
  id           String    @id @default(uuid())
  email        String    @unique
  phone        String?   @unique
  passwordHash String
  fullName     String
  role         UserRole
  isActive     Boolean   @default(true)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  customer      Customer?
  staffProfile  StaffProfile?
  notifications NotificationLog[]
  bookingsCreated Booking[]  @relation("BookingCreatedBy")
}

model Customer {
  id        String    @id @default(uuid())
  userId    String    @unique
  address   String?
  smsOptIn  Boolean   @default(false)
  createdAt DateTime  @default(now())

  user      User      @relation(fields: [userId], references: [id])
  vehicles  Vehicle[]
  bookings  Booking[]
}

model Vehicle {
  id           String      @id @default(uuid())
  customerId   String
  make         String
  model        String
  year         Int
  licensePlate String      @unique
  vehicleType  VehicleType
  colour       String
  vin          String?
  isActive     Boolean     @default(true)
  createdAt    DateTime    @default(now())

  customer  Customer  @relation(fields: [customerId], references: [id])
  bookings  Booking[]
}

model StaffProfile {
  id              String   @id @default(uuid())
  userId          String   @unique
  specialisations String[]
  notes           String?
  createdAt       DateTime @default(now())

  user         User               @relation(fields: [userId], references: [id])
  availability StaffAvailability[]
  leave        StaffLeave[]
  assignments  StaffAssignment[]
}

model StaffAvailability {
  id        String  @id @default(uuid())
  staffId   String
  dayOfWeek Int
  startTime String
  endTime   String
  isActive  Boolean @default(true)

  staff StaffProfile @relation(fields: [staffId], references: [id])
}

model StaffLeave {
  id        String   @id @default(uuid())
  staffId   String
  leaveDate DateTime
  fromTime  String
  toTime    String
  reason    String?
  createdAt DateTime @default(now())

  staff StaffProfile @relation(fields: [staffId], references: [id])
}

model ServiceType {
  id                    String   @id @default(uuid())
  name                  String   @unique
  description           String?
  estimatedDurationMins Int
  basePrice             Decimal  @db.Decimal(10, 2)
  applicableVehicleTypes String[]
  isActive              Boolean  @default(true)
  createdAt             DateTime @default(now())

  bookingItems BookingServiceItem[]
}

model Bay {
  id        String    @id @default(uuid())
  name      String    @unique
  bayNumber Int       @unique
  status    BayStatus @default(active)
  notes     String?
  updatedAt DateTime  @updatedAt

  bookings Booking[]

  @@check(bayNumber >= 1 && bayNumber <= 4, name: "chk_bay_number")
}

model Booking {
  id          String        @id @default(uuid())
  customerId  String
  vehicleId   String
  bayId       String?
  bookingDate String
  slotStart   String
  slotEnd     String
  status      BookingStatus @default(pending)
  notes       String?
  createdById String?
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt

  customer     Customer              @relation(fields: [customerId], references: [id])
  vehicle      Vehicle               @relation(fields: [vehicleId], references: [id])
  bay          Bay?                  @relation(fields: [bayId], references: [id])
  createdBy    User?                 @relation("BookingCreatedBy", fields: [createdById], references: [id])
  serviceItems BookingServiceItem[]
  assignments  StaffAssignment[]
  progressLog  ServiceProgressLog[]

  @@index([bayId, bookingDate, slotStart, slotEnd])
  @@index([customerId, bookingDate(sort: Desc)])
}

model BookingServiceItem {
  id            String @id @default(uuid())
  bookingId     String
  serviceTypeId String

  booking     Booking     @relation(fields: [bookingId], references: [id])
  serviceType ServiceType @relation(fields: [serviceTypeId], references: [id])
}

model StaffAssignment {
  id         String   @id @default(uuid())
  bookingId  String
  staffId    String
  assignedBy String?
  assignedAt DateTime @default(now())

  booking Booking      @relation(fields: [bookingId], references: [id])
  staff   StaffProfile @relation(fields: [staffId], references: [id])

  @@index([bookingId, staffId])
}

model ServiceProgressLog {
  id        String       @id @default(uuid())
  bookingId String
  stage     ServiceStage
  updatedBy String?
  notes     String?
  timestamp DateTime     @default(now())

  booking Booking @relation(fields: [bookingId], references: [id])

  @@index([bookingId, timestamp(sort: Desc)])
}

model NotificationLog {
  id               String       @id @default(uuid())
  userId           String
  channel          NotifChannel
  notificationType String
  payload          String
  status           NotifStatus  @default(pending)
  sentAt           DateTime?
  createdAt        DateTime     @default(now())

  user User @relation(fields: [userId], references: [id])

  @@index([status, createdAt])
}
```

### 7.2 Critical Database Indexes

The indexes above (defined in Prisma schema) translate to:

```sql
-- Slot availability check (most frequent query)
CREATE INDEX "Booking_bayId_bookingDate_slotStart_slotEnd_idx"
  ON "Booking"("bayId", "bookingDate", "slotStart", "slotEnd");

-- Customer service history
CREATE INDEX "Booking_customerId_bookingDate_idx"
  ON "Booking"("customerId", "bookingDate" DESC);

-- Progress log lookups
CREATE INDEX "ServiceProgressLog_bookingId_timestamp_idx"
  ON "ServiceProgressLog"("bookingId", "timestamp" DESC);

-- Notification retry sweep
CREATE INDEX "NotificationLog_status_createdAt_idx"
  ON "NotificationLog"("status", "createdAt");
```

---

## 8. API Design

### 8.1 Base URL & Response Envelope

```
/api/v1/{resource}
```

Success:
```json
{ "data": { ... }, "meta": { "page": 1, "perPage": 20, "total": 150 }, "error": null }
```

Error:
```json
{ "data": null, "error": { "code": "BOOKING_CONFLICT", "message": "Bay 2 is occupied.", "detail": {} } }
```

### 8.2 Endpoint Summary

#### Auth
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| POST | `/auth/register` | `RegisterUseCase` | Public |
| POST | `/auth/login` | `LoginUseCase` | Public |
| POST | `/auth/refresh` | `RefreshTokenUseCase` | Authenticated |
| POST | `/auth/logout` | `LogoutUseCase` | Authenticated |
| POST | `/auth/password-reset/request` | `RequestPasswordResetUseCase` | Public |
| POST | `/auth/password-reset/confirm` | `ConfirmPasswordResetUseCase` | Public |

#### Customers
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| GET | `/customers/me` | `GetCustomerUseCase` | Customer |
| PUT | `/customers/me` | `UpdateCustomerUseCase` | Customer |
| GET | `/customers` | `ListCustomersUseCase` | Admin, Manager |
| GET | `/customers/:id` | `GetCustomerUseCase` | Admin, Manager |
| POST | `/customers` | `CreateCustomerUseCase` | Admin, Manager |

#### Vehicles
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| GET | `/customers/me/vehicles` | `ListVehiclesUseCase` | Customer |
| POST | `/customers/me/vehicles` | `RegisterVehicleUseCase` | Customer |
| PUT | `/customers/me/vehicles/:id` | `UpdateVehicleUseCase` | Customer |
| GET | `/vehicles/:id/history` | `GetVehicleHistoryUseCase` | Customer (own), Admin |

#### Bays
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| GET | `/bays` | `GetBayBoardUseCase` | Admin, Manager, Staff |
| GET | `/bays/:id` | `GetBayDetailUseCase` | Admin, Manager |
| PATCH | `/bays/:id/status` | `SetBayStatusUseCase` | Admin, Manager |
| GET | `/bays/availability` | `GetBayAvailabilityUseCase` | Admin, Manager |

#### Bookings
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| POST | `/bookings` | `CreateBookingUseCase` | Customer, Admin, Manager |
| GET | `/bookings` | `ListBookingsUseCase` | Admin, Manager |
| GET | `/bookings/me` | `ListMyBookingsUseCase` | Customer |
| GET | `/bookings/:id` | `GetBookingUseCase` | Owner, Admin, Staff |
| PATCH | `/bookings/:id/confirm` | `ConfirmBookingUseCase` | Admin, Manager |
| PATCH | `/bookings/:id/bay` | `AssignBayUseCase` | Admin, Manager |
| PATCH | `/bookings/:id/cancel` | `CancelBookingUseCase` | Owner, Admin, Manager |
| PATCH | `/bookings/:id/reschedule` | `RescheduleBookingUseCase` | Owner, Admin, Manager |
| GET | `/bookings/availability` | `GetAvailableSlotsUseCase` | Public |

#### Staff
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| GET | `/staff` | `ListStaffUseCase` | Admin, Manager |
| POST | `/staff` | `CreateStaffUseCase` | Admin |
| GET | `/staff/:id` | `GetStaffUseCase` | Admin, Manager |
| PUT | `/staff/:id` | `UpdateStaffUseCase` | Admin |
| GET | `/staff/free` | `GetFreeStaffUseCase` | Admin, Manager |
| GET | `/staff/me/jobs` | `GetMyJobsUseCase` | Staff |
| PUT | `/staff/:id/availability` | `SetStaffAvailabilityUseCase` | Admin, Staff (own) |
| POST | `/staff/:id/leave` | `LogStaffLeaveUseCase` | Admin, Staff (own) |

#### Assignments & Progress
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| POST | `/bookings/:id/assignments` | `AssignStaffUseCase` | Admin, Manager |
| DELETE | `/bookings/:id/assignments/:staffId` | `RemoveStaffAssignmentUseCase` | Admin, Manager |
| GET | `/bookings/:id/progress` | `GetProgressLogUseCase` | Owner, Admin, Staff |
| POST | `/bookings/:id/progress` | `AdvanceStageUseCase` | Assigned Staff, Admin |
| GET | `/bookings/:id/progress/stream` | SSE stream | Owner |

#### Dashboard & Reports
| Method | Endpoint | Use Case | Roles |
|---|---|---|---|
| GET | `/dashboard/summary` | `GetDailySummaryUseCase` | Admin, Manager |
| GET | `/dashboard/bays` | `GetBayBoardUseCase` | Admin, Manager, Staff |
| GET | `/reports/bookings` | `BookingsReportUseCase` | Admin, Manager |
| GET | `/reports/staff-performance` | `StaffPerformanceReportUseCase` | Admin, Manager |
| GET | `/reports/bay-utilisation` | `BayUtilisationReportUseCase` | Admin, Manager |

---

## 9. Authentication & Authorisation Flow

### 9.1 JWT Strategy

- **Access token**: 30-minute JWT signed with `JWT_SECRET` — payload: `{ sub, role, email }`
- **Refresh token**: 7-day opaque token stored in Redis under `refresh:{token} → userId`
- `@fastify/jwt` plugin verifies access tokens on every protected route via `onRequest` hook

### 9.2 RBAC

| Action | Customer | Staff | Manager | Admin |
|---|:---:|:---:|:---:|:---:|
| Register / Login | ✓ | ✓ | ✓ | ✓ |
| Manage own profile | ✓ | ✓ | ✓ | ✓ |
| View all customers | | | ✓ | ✓ |
| Create booking | ✓ | | ✓ | ✓ |
| Confirm / cancel any booking | | | ✓ | ✓ |
| Assign bay | | | ✓ | ✓ |
| Assign staff | | | ✓ | ✓ |
| Update service progress | | assigned only | ✓ | ✓ |
| Set bay status | | | ✓ | ✓ |
| Manage service catalogue | | | | ✓ |
| View reports | | | ✓ | ✓ |

### 9.3 Login Sequence

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant RT as Fastify Route
    participant UC as LoginUseCase
    participant PR as PrismaUserRepo
    participant PH as BcryptHasher
    participant TS as JwtTokenAdapter
    participant RD as Redis

    U->>RT: POST /auth/login {email, password}
    RT->>UC: execute(LoginInput)
    UC->>PR: findByEmail(email)
    PR-->>UC: User entity
    UC->>PH: verify(password, hash)
    alt Invalid
        UC-->>RT: throw InvalidCredentialsError
        RT-->>U: 401 Unauthorized
    else Valid
        UC->>TS: signAccessToken(user)
        UC->>TS: generateRefreshToken()
        TS->>RD: SET refresh:{token} → userId  EX 604800
        UC-->>RT: { accessToken, refreshToken, role }
        RT-->>U: 200 { data: { accessToken, refreshToken, role } }
    end
```

---

## 10. Core Workflow Sequences

### 10.1 Customer Booking Flow

```mermaid
sequenceDiagram
    autonumber
    actor C as Customer
    participant RT as Fastify Route
    participant UC as CreateBookingUseCase
    participant BaR as IBayRepository
    participant BR as IBookingRepository
    participant UOW as IUnitOfWork
    participant NS as INotificationService
    participant DB as PostgreSQL
    participant RD as Redis

    C->>RT: POST /bookings
    RT->>UC: execute(CreateBookingInput)
    UC->>BaR: findById(bayId)
    UC->>DB: SELECT advisory_lock + findOverlapping()
    alt Slot taken
        UC-->>RT: throw BookingConflictError
        RT-->>C: 409 Conflict
    else Slot free
        UC->>UOW: run(async tx => bookingRepo.save(booking))
        UC->>RD: DEL cache:availability:{date}
        UC->>NS: bookingConfirmed(booking)  — enqueues BullMQ job
        UC-->>RT: Booking entity
        RT-->>C: 201 { data: booking }
    end
```

### 10.2 Advance Service Stage

```mermaid
sequenceDiagram
    autonumber
    actor S as Staff
    participant RT as Fastify Route
    participant UC as AdvanceStageUseCase
    participant BR as IBookingRepository
    participant PR as IProgressRepository
    participant NS as INotificationService
    actor C as Customer (SSE)

    S->>RT: POST /bookings/:id/progress { stage, notes }
    RT->>UC: execute(AdvanceStageInput)
    UC->>BR: findById(bookingId)
    UC->>UC: booking.advanceTo(stage)
    Note over UC: Domain validates transition\nthrows InvalidStageTransitionError if invalid
    UC->>BR: update(booking)
    UC->>PR: appendLog(bookingId, stage, staffId, notes)
    UC->>NS: stageChanged(booking)
    NS-->>C: SSE push { stage, timestamp }
    UC-->>RT: progressLog entry
    RT-->>S: 201 { data: progressLog }
```

### 10.3 Bay Status Change

```mermaid
sequenceDiagram
    autonumber
    actor AM as Admin
    participant RT as Fastify Route
    participant UC as SetBayStatusUseCase
    participant BaR as IBayRepository
    participant BR as IBookingRepository

    AM->>RT: PATCH /bays/:id/status { status: "maintenance" }
    RT->>UC: execute(SetBayStatusInput)
    UC->>BR: findActiveByBayId(bayId)
    alt Has future bookings
        UC-->>RT: throw BayHasActiveBookingsError
        RT-->>AM: 409 { affected_bookings[] }
    else No conflicts
        UC->>BaR: updateStatus(bayId, "maintenance")
        UC-->>RT: Bay entity
        RT-->>AM: 200 { data: bay }
    end
```

---

## 11. Background Jobs & Notifications

BullMQ replaces Celery. The `INotificationService` port decouples use cases from delivery.

```mermaid
graph TD
    subgraph UseCases["Use Cases → INotificationService"]
        UC1["CreateBookingUseCase → bookingConfirmed()"]
        UC2["AdvanceStageUseCase → stageChanged()"]
        UC3["AssignStaffUseCase → staffAssigned()"]
        UC4["CancelBookingUseCase → bookingCancelled()"]
    end

    subgraph Adapter["BullMQNotificationAdapter\n(adapters/notifications/)"]
        NA["Adds job to BullMQ queue\nwith payload"]
    end

    subgraph Workers["BullMQ Workers\n(infrastructure/workers/)"]
        W1["notification.worker.ts\nProcesses email + SMS jobs"]
        W2["scheduled.worker.ts\nReminderJob, CleanupJob"]
    end

    subgraph Scheduled["Scheduled Jobs (BullMQ Repeatable)"]
        S1["sendAppointmentReminders\nEvery day at 08:00"]
        S2["autoCancelStalePending\nEvery hour"]
        S3["cleanupExpiredTokens\nEvery day at 02:00"]
        S4["snapshotDashboardMetrics\nEvery day at 23:55"]
    end

    subgraph Channels["Delivery"]
        E["Nodemailer\n(SMTP / SendGrid)"]
        SM["Twilio SDK\n(SMS)"]
    end

    UseCases --> Adapter --> Workers --> E & SM
    Scheduled --> Workers
```

```typescript
// src/infrastructure/workers/notification.worker.ts
import { Worker, Job } from 'bullmq'
import { redis } from '../redis/redis.client'
import { emailService } from '../../adapters/notifications/email.adapter'
import { smsService } from '../../adapters/notifications/sms.adapter'

export const notificationWorker = new Worker(
  'notifications',
  async (job: Job) => {
    switch (job.name) {
      case 'booking_confirmed':
        await emailService.sendBookingConfirmation(job.data)
        if (job.data.smsOptIn) await smsService.sendBookingConfirmation(job.data)
        break
      case 'stage_changed':
        await emailService.sendStageUpdate(job.data)
        break
      case 'ready_for_pickup':
        await emailService.sendReadyForPickup(job.data)
        if (job.data.smsOptIn) await smsService.sendReadyForPickup(job.data)
        break
    }
  },
  { connection: redis, concurrency: 5 }
)
```

---

## 12. Concurrency & Race Condition Strategy

```mermaid
flowchart TD
    A["CreateBookingUseCase called"] --> B["Redis availability cache\n60s TTL check"]
    B -->|Cache says full| Z1["Return 409 immediately"]
    B -->|Possibly free| C["PostgreSQL advisory lock\nSELECT pg_advisory_xact_lock(hash)"]
    C --> D["Prisma findOverlapping()\ninside locked transaction"]
    D --> E{Conflict?}
    E -->|Yes| Z2["Throw BookingConflictError\nLock auto-released on rollback"]
    E -->|No| F["Prisma booking.create()\nCommit — lock released"]
    F --> G["Redis: DEL cache:availability:{date}"]
```

Advisory lock in Node.js via Prisma raw query:

```typescript
// src/adapters/repositories/prisma-booking.repository.ts
async findOverlappingWithLock(bayId: string, date: string, slot: TimeSlot): Promise<Booking[]> {
  const lockKey = this.hashLockKey(bayId, date, slot.start)

  return this.prisma.$transaction(async (tx) => {
    // Acquire advisory lock — auto-released when transaction ends
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey}::bigint)`

    const rows = await tx.booking.findMany({
      where: {
        bayId,
        bookingDate: date,
        slotStart: { lt: slot.end },
        slotEnd:   { gt: slot.start },
        status: { notIn: ['cancelled', 'completed'] },
      },
    })
    return rows.map(this.toDomain)
  })
}

private hashLockKey(bayId: string, date: string, slotStart: string): number {
  const str = `${bayId}::${date}::${slotStart}`
  let hash = 0
  for (const char of str) hash = (Math.imul(31, hash) + char.charCodeAt(0)) | 0
  return hash
}
```

---

## 13. Caching Strategy

`ICacheService` port is injected into use cases. `IoredisCacheAdapter` implements it.

| Cache Key | TTL | Invalidated By |
|---|---|---|
| `availability:{date}` | 60s | `CreateBookingUseCase`, `CancelBookingUseCase`, `SetBayStatusUseCase` |
| `serviceTypes:active` | 600s | `CreateServiceTypeUseCase`, `UpdateServiceTypeUseCase` |
| `bays:all` | 30s | `SetBayStatusUseCase` |
| `dashboard:summary:{date}` | 30s | Any booking or progress update |
| `staff:free:{date}:{slot}` | 60s | `AssignStaffUseCase`, `SetStaffAvailabilityUseCase` |
| `refresh:{token}` | 7d | `LogoutUseCase`, `RefreshTokenUseCase` |

```typescript
// src/adapters/cache/ioredis-cache.adapter.ts
import { Redis } from 'ioredis'
import { ICacheService } from '../../application/ports/cache.service.port'

export class IoredisCacheAdapter implements ICacheService {
  constructor(private readonly redis: Redis) {}

  async get<T>(key: string): Promise<T | null> {
    const val = await this.redis.get(key)
    return val ? JSON.parse(val) : null
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds)
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key)
  }
}
```

---

## 14. Project Directory Structure

```
vss-backend/
│
├── src/
│   ├── domain/                              # ① Domain — pure TypeScript, zero dependencies
│   │   ├── entities/
│   │   │   ├── booking.entity.ts
│   │   │   ├── bay.entity.ts
│   │   │   ├── customer.entity.ts
│   │   │   ├── vehicle.entity.ts
│   │   │   ├── staff-profile.entity.ts
│   │   │   ├── service-type.entity.ts
│   │   │   └── progress-log.entity.ts
│   │   ├── value-objects/
│   │   │   ├── time-slot.vo.ts
│   │   │   ├── booking-status.vo.ts         # enum + VALID_TRANSITIONS
│   │   │   ├── bay-status.vo.ts
│   │   │   └── vehicle-type.vo.ts
│   │   └── exceptions/
│   │       └── domain.exceptions.ts         # BookingConflictError, BayUnavailableError, etc.
│   │
│   ├── application/                         # ② Application — use cases + port interfaces
│   │   ├── ports/
│   │   │   ├── booking.repository.port.ts
│   │   │   ├── bay.repository.port.ts
│   │   │   ├── customer.repository.port.ts
│   │   │   ├── vehicle.repository.port.ts
│   │   │   ├── staff.repository.port.ts
│   │   │   ├── progress.repository.port.ts
│   │   │   ├── service-type.repository.port.ts
│   │   │   ├── notification.service.port.ts
│   │   │   ├── cache.service.port.ts
│   │   │   ├── token.service.port.ts
│   │   │   ├── password-hasher.port.ts
│   │   │   └── unit-of-work.port.ts
│   │   └── use-cases/
│   │       ├── auth/
│   │       │   ├── login.use-case.ts
│   │       │   ├── register.use-case.ts
│   │       │   ├── refresh-token.use-case.ts
│   │       │   └── logout.use-case.ts
│   │       ├── customers/
│   │       │   ├── create-customer.use-case.ts
│   │       │   ├── get-customer.use-case.ts
│   │       │   └── update-customer.use-case.ts
│   │       ├── vehicles/
│   │       │   ├── register-vehicle.use-case.ts
│   │       │   └── get-vehicle-history.use-case.ts
│   │       ├── bays/
│   │       │   ├── set-bay-status.use-case.ts
│   │       │   ├── assign-bay.use-case.ts
│   │       │   └── get-bay-board.use-case.ts
│   │       ├── bookings/
│   │       │   ├── create-booking.use-case.ts
│   │       │   ├── confirm-booking.use-case.ts
│   │       │   ├── cancel-booking.use-case.ts
│   │       │   ├── reschedule-booking.use-case.ts
│   │       │   └── get-available-slots.use-case.ts
│   │       ├── staff/
│   │       │   ├── assign-staff.use-case.ts
│   │       │   ├── get-free-staff.use-case.ts
│   │       │   └── set-availability.use-case.ts
│   │       ├── progress/
│   │       │   ├── advance-stage.use-case.ts
│   │       │   └── get-progress-log.use-case.ts
│   │       └── reports/
│   │           ├── daily-summary.use-case.ts
│   │           ├── bay-utilisation.use-case.ts
│   │           └── staff-performance.use-case.ts
│   │
│   ├── adapters/                            # ③ Interface Adapters
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── auth/
│   │   │       │   ├── auth.routes.ts
│   │   │       │   └── auth.schemas.ts      # Zod request/response schemas
│   │   │       ├── customers/
│   │   │       │   ├── customers.routes.ts
│   │   │       │   └── customers.schemas.ts
│   │   │       ├── vehicles/
│   │   │       ├── services/
│   │   │       ├── bays/
│   │   │       │   ├── bays.routes.ts
│   │   │       │   └── bays.schemas.ts
│   │   │       ├── bookings/
│   │   │       │   ├── bookings.routes.ts
│   │   │       │   └── bookings.schemas.ts
│   │   │       ├── staff/
│   │   │       ├── progress/
│   │   │       │   ├── progress.routes.ts   # Includes SSE endpoint
│   │   │       │   └── progress.schemas.ts
│   │   │       ├── dashboard/
│   │   │       └── reports/
│   │   ├── repositories/
│   │   │   ├── prisma-booking.repository.ts
│   │   │   ├── prisma-bay.repository.ts
│   │   │   ├── prisma-customer.repository.ts
│   │   │   ├── prisma-vehicle.repository.ts
│   │   │   ├── prisma-staff.repository.ts
│   │   │   └── prisma-progress.repository.ts
│   │   ├── cache/
│   │   │   └── ioredis-cache.adapter.ts
│   │   ├── auth/
│   │   │   ├── fastify-jwt.adapter.ts       # implements ITokenService
│   │   │   └── bcrypt-hasher.adapter.ts     # implements IPasswordHasher
│   │   ├── notifications/
│   │   │   ├── bullmq-notification.adapter.ts  # implements INotificationService
│   │   │   ├── email.adapter.ts             # Nodemailer wrapper
│   │   │   ├── sms.adapter.ts               # Twilio wrapper
│   │   │   └── templates/                   # Handlebars email templates
│   │   └── unit-of-work.ts                  # PrismaUnitOfWork
│   │
│   ├── infrastructure/                      # ④ Frameworks & Drivers
│   │   ├── fastify/
│   │   │   └── app.ts                       # Fastify instance + plugins registration
│   │   ├── database/
│   │   │   └── prisma.client.ts             # PrismaClient singleton
│   │   ├── redis/
│   │   │   └── redis.client.ts              # ioredis singleton
│   │   ├── workers/
│   │   │   ├── notification.worker.ts       # BullMQ worker
│   │   │   └── scheduled.worker.ts          # BullMQ repeatable jobs
│   │   ├── container/
│   │   │   └── index.ts                     # Composition root — wire all layers
│   │   └── config/
│   │       └── env.ts                       # Zod-validated env vars
│   │
│   └── main.ts                              # Entry point — starts Fastify + workers
│
├── prisma/
│   ├── schema.prisma                        # Prisma schema (all models)
│   ├── migrations/                          # Auto-generated migration files
│   └── seed.ts                              # Seed bays, admin user, service types
│
├── tests/
│   ├── unit/
│   │   ├── domain/
│   │   │   ├── booking.entity.test.ts       # Pure domain tests — no DB
│   │   │   └── time-slot.vo.test.ts
│   │   └── application/
│   │       ├── create-booking.use-case.test.ts   # Mocked ports
│   │       └── advance-stage.use-case.test.ts
│   └── integration/
│       ├── bookings.api.test.ts             # Full Fastify + real test DB
│       └── auth.api.test.ts
│
├── package.json
├── tsconfig.json                            # strict: true, moduleResolution: bundler
├── vitest.config.ts
├── Dockerfile
├── docker-compose.yml
├── docker-compose.test.yml
├── .env.example
└── README.md
```

---

## 15. Dependency Wiring (Composition Root)

`src/infrastructure/container/index.ts` is the only place where concrete implementations are bound to abstract ports.

```typescript
// src/infrastructure/container/index.ts
import { PrismaClient } from '@prisma/client'
import { Redis } from 'ioredis'
import { Queue } from 'bullmq'

import { PrismaBookingRepository }    from '../../adapters/repositories/prisma-booking.repository'
import { PrismaBayRepository }        from '../../adapters/repositories/prisma-bay.repository'
import { PrismaCustomerRepository }   from '../../adapters/repositories/prisma-customer.repository'
import { IoredisCacheAdapter }        from '../../adapters/cache/ioredis-cache.adapter'
import { BullMQNotificationAdapter }  from '../../adapters/notifications/bullmq-notification.adapter'
import { BcryptHasherAdapter }        from '../../adapters/auth/bcrypt-hasher.adapter'
import { PrismaUnitOfWork }           from '../../adapters/unit-of-work'

import { CreateBookingUseCase }       from '../../application/use-cases/bookings/create-booking.use-case'
import { AdvanceStageUseCase }        from '../../application/use-cases/progress/advance-stage.use-case'
import { SetBayStatusUseCase }        from '../../application/use-cases/bays/set-bay-status.use-case'
import { LoginUseCase }               from '../../application/use-cases/auth/login.use-case'

const prisma = new PrismaClient()
const redis  = new Redis(process.env.REDIS_URL!)
const notificationQueue = new Queue('notifications', { connection: redis })

// Adapters
const bookingRepo    = new PrismaBookingRepository(prisma)
const bayRepo        = new PrismaBayRepository(prisma)
const customerRepo   = new PrismaCustomerRepository(prisma)
const cache          = new IoredisCacheAdapter(redis)
const notifications  = new BullMQNotificationAdapter(notificationQueue)
const passwordHasher = new BcryptHasherAdapter()
const uow            = new PrismaUnitOfWork(prisma)

// Use Cases — injected with their concrete adapter implementations
export const useCases = {
  createBooking:  new CreateBookingUseCase(bookingRepo, bayRepo, uow, notifications),
  advanceStage:   new AdvanceStageUseCase(bookingRepo, new PrismaProgressRepository(prisma), uow, notifications),
  setBayStatus:   new SetBayStatusUseCase(bayRepo, bookingRepo, uow),
  login:          new LoginUseCase(customerRepo, passwordHasher, cache),
}

export { prisma, redis }
```

```mermaid
graph LR
    C["container/index.ts\n(Composition Root)"]
    C -->|binds| RI["PrismaBookingRepository\n→ IBookingRepository"]
    C -->|binds| CI["IoredisCacheAdapter\n→ ICacheService"]
    C -->|binds| NI["BullMQNotificationAdapter\n→ INotificationService"]
    C -->|binds| PH["BcryptHasherAdapter\n→ IPasswordHasher"]
    C -->|binds| UW["PrismaUnitOfWork\n→ IUnitOfWork"]
    C -->|injects into| UC["Use Cases\n(application layer)"]
```

---

## 16. Deployment Architecture

```mermaid
graph TD
    subgraph Internet
        USR["Browser / Next.js Frontend"]
    end

    subgraph Proxy["Reverse Proxy"]
        NGX["Nginx\n(TLS termination, rate limiting)"]
    end

    subgraph App["Application Tier (Docker)"]
        API1["Node.js API 1\n(Fastify, pm2 cluster)"]
        API2["Node.js API 2\n(Fastify, pm2 cluster)"]
        CW["BullMQ Worker\n(notification jobs)"]
        CWS["BullMQ Scheduler\n(repeatable jobs)"]
    end

    subgraph Data["Data Tier"]
        PG[("PostgreSQL 16\nPrimary")]
        PGRO[("PostgreSQL\nRead Replica\nreports")]
        RD[("Redis 7\nCache + Queue")]
    end

    subgraph Ext["External Services"]
        SMTP["SendGrid\n(email)"]
        TWI["Twilio\n(SMS)"]
    end

    USR --> NGX --> API1 & API2
    API1 & API2 --> PG & RD & PGRO
    CW --> PG & RD & SMTP & TWI
    CWS --> PG & RD & SMTP & TWI

    style Internet fill:#dbeafe
    style Proxy fill:#dcfce7
    style App fill:#fef9c3
    style Data fill:#fce7f3
    style Ext fill:#f3f4f6
```

### Docker Compose Services

```yaml
# docker-compose.yml (abbreviated)
services:
  api:
    build: .
    command: node dist/main.js
    environment:
      - DATABASE_URL=postgresql://user:pass@postgres:5432/vss_db
      - REDIS_URL=redis://redis:6379
    depends_on: [postgres, redis]

  worker:
    build: .
    command: node dist/infrastructure/workers/notification.worker.js
    depends_on: [postgres, redis]

  scheduler:
    build: .
    command: node dist/infrastructure/workers/scheduled.worker.js
    depends_on: [redis]

  postgres:
    image: postgres:16-alpine
    volumes: [postgres_data:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes: [redis_data:/data]

  nginx:
    image: nginx:alpine
    ports: ["443:443", "80:80"]
    depends_on: [api]
```

---

## 17. Non-Functional Design Decisions

### Performance

| Concern | Approach |
|---|---|
| Fastify over Express | ~3× request throughput; JSON schema validation via Ajv at the framework level |
| Prisma N+1 prevention | Use `include` for eager loading; never lazy-load in loops |
| Slot availability | Redis 60s cache + advisory lock — no repeated DB full-scans |
| Report queries | Read replica; BullMQ `daily-summary` job pre-aggregates overnight |
| Node.js clustering | `pm2 cluster` mode uses all CPU cores in production |

### Security

| Concern | Approach |
|---|---|
| SQL injection | Prisma parameterised queries; raw SQL only via `$queryRaw` with tagged literals |
| Brute-force | `@fastify/rate-limit` — 5 failed login attempts → 15-min block per IP tracked in Redis |
| Secrets | `env.ts` uses Zod to validate all env vars at startup; crash-fast on missing secrets |
| CORS | `@fastify/cors` with strict origin allowlist |
| JWT secret rotation | Configurable `JWT_SECRET`; refresh tokens purged from Redis on logout |

### Observability

| Concern | Tool |
|---|---|
| Structured logging | Pino (built into Fastify) — JSON logs with `requestId`, `userId`, `durationMs` |
| Health checks | `GET /health` liveness · `GET /health/ready` (checks Prisma + Redis ping) |
| Request ID | Fastify `requestId` on every request; propagated to BullMQ job metadata |

---

## 18. Migration & Seed Strategy

### Prisma Migrate Workflow

```bash
# After editing prisma/schema.prisma
npx prisma migrate dev --name describe_change   # creates + applies migration
npx prisma migrate deploy                        # CI/CD production apply
npx prisma migrate reset                         # reset dev DB + re-seed
```

### Seed Flow

```mermaid
flowchart LR
    S1["Create 4 Bays\nbayNumber 1–4, status=active"]
    S2["Create Admin User\nfrom ADMIN_EMAIL + ADMIN_PASSWORD env vars"]
    S3["Seed Service Types\nOil Change, Full Service,\nTyre Rotation, Brake Check"]
    S4["System ready"]
    S1 --> S2 --> S3 --> S4
```

```bash
npx prisma db seed   # runs prisma/seed.ts — idempotent via upsert
```

```typescript
// prisma/seed.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  // Bays — upsert is idempotent
  for (let i = 1; i <= 4; i++) {
    await prisma.bay.upsert({
      where:  { bayNumber: i },
      update: {},
      create: { name: `Bay ${i}`, bayNumber: i, status: 'active' },
    })
  }

  // Admin user
  await prisma.user.upsert({
    where:  { email: process.env.ADMIN_EMAIL! },
    update: {},
    create: {
      email:        process.env.ADMIN_EMAIL!,
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD!, 12),
      fullName:     'Station Admin',
      role:         'admin',
    },
  })

  // Service types
  const services = [
    { name: 'Oil Change',     estimatedDurationMins: 60,  basePrice: 3500 },
    { name: 'Full Service',   estimatedDurationMins: 180, basePrice: 12000 },
    { name: 'Tyre Rotation',  estimatedDurationMins: 45,  basePrice: 1500 },
    { name: 'Brake Check',    estimatedDurationMins: 30,  basePrice: 800 },
  ]
  for (const svc of services) {
    await prisma.serviceType.upsert({
      where:  { name: svc.name },
      update: {},
      create: { ...svc, applicableVehicleTypes: ['car', 'van', 'motorcycle'] },
    })
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
```

---

## Appendix — Key Environment Variables

```bash
# App
NODE_ENV=production
PORT=8000
JWT_SECRET=<256-bit random>
JWT_EXPIRES_IN=30m
REFRESH_TOKEN_EXPIRES_DAYS=7
CANCELLATION_CUTOFF_HOURS=4
ALLOWED_ORIGINS=https://yourstation.com

# Database
DATABASE_URL=postgresql://user:pass@postgres:5432/vss_db

# Redis
REDIS_URL=redis://redis:6379

# Email
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<sendgrid_api_key>
MAIL_FROM=noreply@yourstation.com

# SMS
TWILIO_ACCOUNT_SID=<sid>
TWILIO_AUTH_TOKEN=<token>
TWILIO_FROM_NUMBER=+94XXXXXXXXX

# Admin seed
ADMIN_EMAIL=admin@yourstation.com
ADMIN_PASSWORD=<strong_password>
```

---

*Document ends — Backend Architecture v3.0 (Node.js / TypeScript / Fastify / Prisma)*

*Dependency Rule enforced: `domain` ← `application` ← `adapters` ← `infrastructure`. No arrow ever points outward.*

*Migration from Python: FastAPI → Fastify · SQLAlchemy → Prisma · Alembic → Prisma Migrate · Celery → BullMQ · Pydantic → Zod · pytest → Vitest*
