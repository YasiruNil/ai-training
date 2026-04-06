# BE-10 — Notifications & Background Jobs

| Field | Detail |
|-------|--------|
| Epic ID | BE-10 |
| Title | Notifications & Background Jobs |
| Priority | High |
| Depends On | BE-01, BE-02, BE-06, BE-08, BE-09 |
| Blocks | None |
| Estimated Effort | Large |

---

## Summary

Build the notification delivery system and all background job workers. Notifications are triggered by business events (booking confirmed, stage changed, vehicle ready, booking cancelled) and delivered via email (Nodemailer/SendGrid) and SMS (Twilio). BullMQ replaces any manual notification calls, ensuring reliable async delivery with retry logic. Scheduled jobs handle recurring operations: appointment reminders, stale booking auto-cancellation, token cleanup, and dashboard metric snapshots.

---

## Business Value

- Customers staying informed without calling — target: 60% reduction in inbound status calls
- 24-hour appointment reminders reduce no-shows and protect bay utilisation
- Auto-cancellation of stale pending bookings frees up slots automatically
- Reliable async delivery means a slow SMTP server never blocks a booking API response
- Full notification log gives the admin an audit trail of every communication sent

---

## Scope

### In Scope

**Event-Triggered Notifications (via BullMQ jobs)**

| Trigger Event | Channel | Recipient |
|---|---|---|
| Booking created | Email | Customer |
| Booking confirmed | Email + SMS (if opted in) | Customer |
| Booking cancelled | Email | Customer |
| Staff assigned to booking | Email | Assigned staff member(s) |
| Stage changed | Email | Customer |
| Vehicle `ready` | Email + SMS (if opted in) | Customer |
| Booking reminder (24h before) | Email + SMS (if opted in) | Customer |
| Password reset requested | Email | User |

**Scheduled Jobs (BullMQ Repeatable)**
- `sendAppointmentReminders` — runs daily at 08:00; queries bookings for tomorrow; enqueues reminder jobs
- `autoCancelStalePending` — runs every hour; cancels `pending` bookings older than 24 hours with no admin confirmation
- `cleanupExpiredTokens` — runs daily at 02:00; removes expired refresh and password-reset tokens from Redis
- `snapshotDashboardMetrics` — runs daily at 23:55; writes a daily summary record to a `DashboardSnapshot` table (used by the reports epic BE-11)

**Infrastructure**
- `BullMQNotificationAdapter` implementing `INotificationService` port
- `NotificationWorker` processing jobs from the `notifications` queue
- `ScheduledWorker` registering repeatable BullMQ jobs
- `EmailAdapter` wrapping Nodemailer with template rendering (Handlebars)
- `SmsAdapter` wrapping the Twilio Node.js SDK
- `NotificationLog` table: every sent/failed notification is recorded with `channel`, `type`, `status`, `sentAt`
- Email templates (Handlebars `.hbs`): booking confirmation, stage update, vehicle ready, reminder, cancellation, password reset

**Retry & Error Handling**
- Failed jobs retried up to 3 times with exponential backoff (1s, 5s, 25s)
- After 3 failures, job moves to the BullMQ dead-letter queue; `NotificationLog.status` set to `failed`
- Operators can inspect and replay failed jobs via BullMQ's native queue management

### Out of Scope

- Push notifications (native mobile — out of scope per PRD)
- WhatsApp or other channels (future)
- Customer-configurable notification preferences beyond `smsOptIn` (future)
- In-app notification centre / inbox (future)

---

## User Stories

**BE-10-S1:** As a customer, I receive a booking confirmation email (and SMS if opted in) immediately after my booking is created so I have a written record of my appointment.

**BE-10-S2:** As a customer, I receive a reminder email and SMS 24 hours before my appointment so I don't forget to bring my vehicle in.

**BE-10-S3:** As a customer, I receive an email notification when my vehicle's service stage changes so I can track progress even when not watching the live tracker.

**BE-10-S4:** As a customer, I receive an email and SMS when my vehicle is ready for collection — the most important notification in the platform.

**BE-10-S5:** As a customer, I receive a confirmation email when my booking is cancelled.

**BE-10-S6:** As a staff member, I receive an email when I am assigned to a booking so I can prepare for that job.

**BE-10-S7:** As an admin, slow or failed email delivery does not block the booking API response — notifications are always processed asynchronously.

**BE-10-S8:** As an admin, I can see a log of all notifications sent (email/SMS, type, status, timestamp) for any booking or user so I can investigate missed communications.

**BE-10-S9:** As the system, stale `pending` bookings older than 24 hours without admin confirmation are automatically cancelled every hour and the customer is notified.

**BE-10-S10:** As the system, appointment reminder jobs are enqueued daily at 08:00 for all confirmed bookings scheduled for tomorrow.

---

## Acceptance Criteria

- [ ] `POST /bookings` success enqueues a `booking_confirmed` job in the BullMQ `notifications` queue within 100ms
- [ ] `NotificationWorker` processes `booking_confirmed` job and calls `EmailAdapter.sendBookingConfirmation()`; if `customer.smsOptIn: true`, also calls `SmsAdapter.sendBookingConfirmation()`
- [ ] Each processed notification creates a `NotificationLog` entry with `status: "sent"` and `sentAt`
- [ ] A failed email delivery (SMTP error) retries 3 times; after exhaustion, `NotificationLog.status = "failed"` and the job appears in the dead-letter queue
- [ ] `sendAppointmentReminders` scheduled job runs at 08:00 daily; queries all `confirmed` bookings with `bookingDate = tomorrow`; enqueues one `appointment_reminder` job per booking
- [ ] `autoCancelStalePending` runs hourly; finds all `pending` bookings where `createdAt < now - 24h`; cancels them; enqueues a `booking_cancelled` notification per booking
- [ ] `cleanupExpiredTokens` runs at 02:00; scans Redis for `refresh:*` keys past 7-day TTL (edge case cleanup) and `pwd_reset:*` keys past 1-hour TTL
- [ ] Vehicle `ready` notification: SMS delivered within 60s of `stage = ready` (integration test with Twilio test credentials)
- [ ] Email templates render correctly with all booking fields (date, time, bay number, service list, customer name)
- [ ] `NotificationLog` records are queryable via `GET /bookings/:id/notifications` (Admin, Manager only) — optional but recommended
- [ ] No customer PII is logged in Pino output (email addresses, phone numbers, vehicle plates scrubbed from logs)
- [ ] Workers run with `concurrency: 5`; no single slow job blocks all others

---

## Technical Notes

- `INotificationService.bookingConfirmed(booking)` in the use case just calls `bullmq.add('notifications', 'booking_confirmed', payload)` — the port hides BullMQ from the application layer completely
- Email templates are Handlebars `.hbs` files in `src/adapters/notifications/templates/`; rendered with `nodemailer` `html` option
- Twilio SMS uses `client.messages.create({ to, from, body })` — wrap in the `SmsAdapter` to keep Twilio SDK out of the application layer
- Scheduled jobs must be registered idempotently at startup (BullMQ `upsertJobScheduler` or `addBulk` with `repeat: { pattern: '0 8 * * *' }` cron syntax)
- `NotificationLog` index: `(status, createdAt)` — used by the retry sweep query

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `BullMQNotificationAdapter` — verify correct job name and payload enqueued (mock BullMQ)
- Unit tests: `NotificationWorker` — mock email and SMS adapters; verify routing by job name
- Integration test: full flow — create booking → worker processes job → `NotificationLog` entry with `status: "sent"`
- Integration test: simulate SMTP failure → assert retry count increments → assert `status: "failed"` after 3 attempts
- Integration test: `autoCancelStalePending` — seed a 25-hour-old pending booking → run job → verify status = cancelled and notification enqueued
- Verify no phone numbers or email addresses appear in test log output
