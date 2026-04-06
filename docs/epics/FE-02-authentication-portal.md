# FE-02 — Authentication Portal

| Field | Detail |
|-------|--------|
| Epic ID | FE-02 |
| Title | Authentication Portal |
| Priority | Critical |
| Depends On | FE-01, FE-03 |
| Blocks | FE-04, FE-05, FE-06, FE-07, FE-08, FE-09, FE-10, FE-11 |
| Estimated Effort | Medium |

---

## Summary

Build the complete public authentication portal: login, customer self-registration, and password reset. All three pages live in the `(public)` route group with a centred card layout. Post-login, users are redirected to their role-appropriate portal. The Zustand auth store is initialised here and persisted across sessions.

---

## Business Value

Authentication is the first touchpoint every user experiences. A fast, clear, and trust-building login/register flow directly impacts adoption:
- Customers who can self-register without assistance are required for the >80% self-registration KPI
- A frictionless login gets mechanics into their job list quickly — important in a time-pressured workshop context
- Password reset prevents support calls from locked-out customers

---

## Scope

### In Scope

**Pages**
- `app/(public)/login/page.tsx` — login form (email + password, submit button)
- `app/(public)/register/page.tsx` — customer self-registration (full name, email, phone, password, confirm password)
- `app/(public)/forgot-password/page.tsx` — password reset request (email input)
- Confirmation state on `/forgot-password` after successful request: "Check your email" message

**Feature Module — `features/auth/`**
- `api/auth.api.ts` — `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/password-reset/request`
- `hooks/useLogin.ts` — TanStack mutation: calls API, stores tokens in Zustand, redirects by role
- `hooks/useRegister.ts` — TanStack mutation: calls API, auto-logs-in on success, redirects to `/customer/dashboard`
- `hooks/useCurrentUser.ts` — returns decoded JWT claims from Zustand auth store
- `hooks/useLogout.ts` — calls `/auth/logout`, clears Zustand store, redirects to `/login`
- `stores/auth.store.ts` — Zustand v5 store: `accessToken`, `refreshToken`, `user` (decoded JWT claims), `setTokens()`, `clearAuth()`, `isAuthenticated()`
- `types/auth.types.ts` — `JwtClaims`, `LoginDto`, `RegisterDto`, `AuthResponse`
- `components/LoginForm.tsx` — React Hook Form + Zod; `useActionState`-ready
- `components/RegisterForm.tsx` — React Hook Form + Zod; multi-field validation
- `components/ForgotPasswordForm.tsx` — single email field

**Zod Schemas**
- `LoginSchema` — email format, password min 8 chars
- `RegisterSchema` — all fields required; password confirmation match; phone format
- `ForgotPasswordSchema` — email format only

**Post-Login Role Redirect**

| Role | Redirect |
|------|----------|
| `customer` | `/customer/dashboard` |
| `staff` | `/staff/dashboard` |
| `admin` | `/admin/dashboard` |
| `manager` | `/admin/dashboard` |

**Token Persistence**
- `accessToken` and `refreshToken` stored in Zustand with `persist` middleware (localStorage key: `vss-auth`)
- `accessToken` also written to a cookie (`access_token`) so `middleware.ts` can read it on the edge
- On app load, `useCurrentUser` checks token expiry and triggers silent refresh if within 5-minute window

### Out of Scope

- OAuth / social login (future)
- Email verification flow (future — v1.0 is open registration)
- Admin-created staff account onboarding email (handled by BE-02; frontend just receives the link)
- "Remember me" toggle (token already persists 7 days by default)

---

## User Stories

**FE-02-S1:** As a new customer, I can fill in my name, email, phone number, and password to create an account so I can start booking services.

**FE-02-S2:** As a returning user, I can log in with my email and password and be redirected to my role-specific portal immediately, so I can start working without extra navigation steps.

**FE-02-S3:** As a user, I see inline validation errors (e.g. "Email is invalid", "Password must be at least 8 characters") before I submit the form, so I can correct mistakes instantly.

**FE-02-S4:** As a user, I see a loading spinner on the submit button while my credentials are being verified, so I know the form is processing.

**FE-02-S5:** As a user who enters wrong credentials, I see a clear error toast ("Incorrect email or password") without revealing which field was wrong, so security is maintained.

**FE-02-S6:** As a user who forgot their password, I can enter my email address and receive a reset link, so I can regain access to my account.

**FE-02-S7:** As an authenticated user, if I navigate to `/login` I am automatically redirected to my portal dashboard, so I never see the login page while already signed in.

**FE-02-S8:** As a user, my session persists across browser tabs and page refreshes without re-entering credentials, so I stay logged in for the duration of the 7-day refresh window.

---

## Acceptance Criteria

- [ ] `POST /login` with valid credentials stores tokens in Zustand and redirects to the correct portal (verified for all 4 roles)
- [ ] `POST /login` with invalid credentials shows a Sonner error toast with the message "Incorrect email or password"; no field-level error that reveals which was wrong
- [ ] Register form shows inline Zod errors per field before API call; "Passwords do not match" shown when confirmation doesn't match
- [ ] Submit button shows `useFormStatus` `pending` spinner while mutation is in flight; disabled during pending
- [ ] Successful registration auto-logs the user in and redirects to `/customer/dashboard`
- [ ] Duplicate email on registration shows toast "An account with this email already exists"
- [ ] Forgot password form submits and shows a success state ("If this email exists, you'll receive a reset link") regardless of whether the email is registered (no enumeration)
- [ ] Navigating to `/login` while already authenticated redirects to the user's portal dashboard (middleware handles this)
- [ ] Zustand `vss-auth` key persists in localStorage after login; refreshing the page maintains the authenticated state
- [ ] `access_token` cookie is set with `SameSite=Strict`; readable by `middleware.ts` on subsequent navigations
- [ ] All form inputs have correct `type` attributes (`type="email"`, `type="password"`), labels, and `aria-describedby` for error messages
- [ ] Tab order flows correctly through the form: Email → Password → Submit
- [ ] All pages in the `(public)` route group render with the centred card layout (not a portal sidebar)

---

## Technical Notes

- `useLogin` hook writes the token to **both** Zustand (for client-side use) and a browser cookie (for `middleware.ts` edge access): `document.cookie = \`access_token=${token}; path=/; SameSite=Strict\``
- Refresh token is stored in Zustand only — never needs to be readable by middleware
- `useCurrentUser` is a thin selector over `useAuthStore((s) => s.user)` — no API call
- `RegisterForm` uses React Hook Form `watch` for the confirm-password cross-field validation via Zod's `.refine()`
- On mount, `providers.tsx` checks `user.exp` and silently calls `POST /auth/refresh` if token expires within 5 minutes — keeps the session fresh for long-running admin sessions
- Error codes from the backend (`INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`) are mapped to user-friendly messages in `useLogin` / `useRegister` — no raw error codes shown to users

---

## Definition of Done

- All acceptance criteria checked
- Unit tests: `LoginForm` — renders, submits, shows error state
- Unit tests: `RegisterForm` — password mismatch validation, duplicate email error
- Unit tests: `useAuthStore` — `setTokens` decodes JWT correctly, `isAuthenticated` returns false for expired token
- Playwright E2E: login → redirected to correct portal for each role
- Playwright E2E: register → auto-login → `/customer/dashboard`
- Accessibility audit: all form fields pass WCAG AA (axe-core)
