# Skillify — Project Audit & Recovery Report

**Scope:** full audit, repair, and verification of the existing Skillify MERN application
without changing its architecture, UI or feature set.

**Environment:** Windows 11, Node.js v24.18.0, npm 12.0.2.
**Date:** 2026-11-25.

---

## 1. Executive summary

| Area | Before | After |
| --- | --- | --- |
| Backend boot | Started, but debug logs left in `server.js`, listened on port **0**, no DB reachable | Verified: boots, connects, serves `/health` |
| Route coverage | `payments`, `subscriptions`, `webhooks` routers existed but were **never mounted** | All mounted; webhook raw-body ordering fixed |
| Socket.IO auth | Always failed (wrong JWT claim) | Verified with a real authenticated handshake |
| Refresh token rotation | Rotation replaced a token with an identical one | Rotation verified effective (unique `jti`) |
| Course keyword search | Crashed (no text index) and pagination totals ignored `search` | Works, index added, totals consistent |
| Progress completion | Duplicate lesson entries (ObjectId vs string compare) | Verified single entry |
| Lesson read authorization | Any authenticated user could read any lesson body | Gated like video access |
| Frontend build | Passed | Passes (158 modules) |
| Frontend lint | **Crashed** — missing ESLint plugin | 0 errors, 7 warnings |
| Backend tests | **None** (script existed, no tests/config) | 34 integration tests, all passing |
| Server dependency advisories | 18 (incl. 2 critical) | 2 (both need semver-major upgrades) |
| Client dependency advisories | 18 (incl. 2 critical) | 4 (Vite/React Router majors, see §9) |

**Blocking external limitation:** the configured MongoDB Atlas cluster rejects connections from
this machine (`MongooseServerSelectionError`, IP not in the Network Access list). Therefore all
database-backed verification in this report was run against a real MongoDB instance started by
`mongodb-memory-server`, not against production data. See §10.

---

## 2. Initial issues discovered

### 2.1 Critical

| # | Issue | Root cause | Impact |
| --- | --- | --- | --- |
| C1 | `/api/payments`, `/api/subscriptions`, `/api/webhooks` returned 404 | `src/app.js` never imported or mounted those three routers | Paid checkout, subscription management and Stripe webhooks were entirely dead |
| C2 | Stripe webhook verification could never succeed | `express.raw` was applied inside the router, which was mounted *after* `express.json()`, so `req.body` was already an object, not a Buffer | `stripe.webhooks.constructEvent` always threw |
| C3 | Socket.IO rejected every connection | `socket.js` read `decoded.id` while `User.generateTokens()` signs `{ userId, ... }` | No real-time announcements/discussions worked |
| C4 | Course keyword search threw a Mongo error | `getCourses` used `$text` with no text index on `Course` | `GET /api/courses?search=…` failed |
| C5 | Subscription checkout always failed validation | `Subscription.create({ status: 'pending' })` but `pending` was not in the schema enum | Subscriptions could never be created |
| C6 | Server could listen on port 0 | `port: process.env.PORT` returned the string `"0"` when `PORT` came from the shell environment (dotenv does not override existing vars) | API unreachable at the port the frontend/proxy expects |
| C7 | Frontend `npm run lint` crashed | `.eslintrc.cjs` referenced `eslint-plugin-react-refresh`, which was not in `devDependencies` | Lint gate unusable |

### 2.2 High

| # | Issue | Root cause | Impact |
| --- | --- | --- | --- |
| H1 | Refresh-token rotation was a no-op | JWT signing is deterministic within the same second, so the "new" refresh token equalled the old one | Replaced tokens stayed valid; revocation impossible, session fixation risk |
| H2 | Enrolment/lesson progress double-counted | `progress.completedLessons.includes(lessonId)` compares ObjectIds to a string, always false | Duplicate lesson entries and inflated percentages |
| H3 | Any authenticated user could read any lesson body | `getLessonById` had no access check while `getSecureVideoUrl` did | Paid lesson notes/resources leaked; the video paywall was cosmetic |
| H4 | Refresh/logout ignored the cookie | `req.body || req.cookies` picks `req.body` (always `{}` with `express.json`) and never falls through | Cookie-based refresh/logout silently broke |
| H5 | `forgot-password` returned 500 when SMTP failed | The email send was awaited without a guard | Reset flow appeared broken and leaked provider errors |
| H6 | Course editor pages bypassed the auth header | `CreateCourse`/`ManageCourse`/`LessonPlayer` used raw `axios` with `withCredentials` but no `Authorization` header | Worked only via the dev-proxy cookie; broke on any cross-origin deployment |
| H7 | Journey pages crashed on incomplete data | `CourseList` called `course.category.toLowerCase()` unguarded; analytics pages used `course.price` which does not exist | Blank screens / NaN for legacy records |
| H8 | Broken auth links | `Login` linked to `/forgot-password`; reset emails linked to `/reset-password`; neither route existed | 404s on the whole password-recovery path |
| H9 | `multer@1.4.5-lts.2` / `ws` / `body-parser` / `path-to-regexp` advisories | Outdated transitive and direct deps | 2 critical, 11 high advisories before repair |

### 2.3 Medium / Low

- `Course` model had no `price`/`isFree` fields while `payment.controller` and
  `analytics.controller` used them → `NaN` revenue and a non-functional free-course guard.
- `getCourses` computed `countDocuments` from a query that ignored `search` → wrong pagination.
- `submitQuiz` did not validate that `answers` was an array.
- `analytics.getStudentProgress` crashed if a referenced course had been deleted.
- No Cloudinary configuration check: uploads failed with a generic "Failed to upload image".
- `server/.env.example` began with a stray `[TEMPLATE]` line and documented `GEMINI_API_KEY`
  although the implementation calls OpenRouter; Stripe price IDs were missing.
- `client/.env.example` did not exist.
- `server/package.json` declared an unused `uuid` dependency.
- Dead/unused code: `rbac.middleware.js` (nothing imports it), `csrfProtection` (unused),
  `validation.schemas.createCourse/createLesson/createQuiz` (unused), `QuizList` had a long
  comment block describing uncertainty about endpoints.
- README was inaccurate: referenced Google Gemini, `/payments/create-intent`, `/webhook`,
  certificates, and "production ready" claims.
- ~40 pre-existing ESLint errors (unused React imports/icons, unescaped entities, a tab in JSX).
- `server.js` contained three debugging `console.log` statements about the Mongo URI.

---

## 3. Files modified

### Backend

| File | Change |
| --- | --- |
| `server.js` | Removed debug logs; Mongo error now names the Atlas allowlist as a likely cause |
| `src/config/config.js` | `port: Number(process.env.PORT) \|\| 5000` |
| `src/app.js` | Mounts `payment`, `subscription` and `webhook` routers; webhook mounted before `express.json()` |
| `src/socket.js` | Uses `decoded.userId`; CORS accepts the configured client plus the two Vite ports |
| `src/models/User.js` | Refresh tokens carry a unique `jti` |
| `src/models/Course.js` | Text index on title + shortDescription + description + tags; added `isFree` (default `true`) and `price` (default `0`) |
| `src/models/Subscription.js` | Added `pending` to the status enum |
| `src/controllers/auth.controller.js` | Refresh/logout fall back to cookies; password-reset email failures no longer 500 |
| `src/controllers/course.controller.js` | Single `filter` object drives both the query and the count; search uses the text index |
| `src/controllers/lesson.controller.js` | `getLessonById` enforces enrollment/instructor/admin (free-preview lessons excepted) |
| `src/controllers/progress.controller.js` | String-based ObjectId comparison; rejects lessons from another course |
| `src/controllers/quiz.controller.js` | Rejects non-array `answers` |
| `src/controllers/analytics.controller.js` | `price` guarded; deleted courses filtered out |
| `src/controllers/payment.controller.js` | Free-course guard works for legacy documents without `isFree` |
| `src/services/storage.service.js` | Explicit "Cloudinary is not configured" guard |
| `package.json` | New `test`/`test:watch` scripts, `mongodb-memory-server` devDependency, `uuid` removed, audit-driven patch upgrades |
| `.env.example` | Rewritten (OpenRouter, Stripe price IDs, no `[TEMPLATE]`) |
| `jest.config.js` | **New** — ESM Jest config |
| `tests/api.test.js` | **New** — 34 integration tests |

### Frontend

| File | Change |
| --- | --- |
| `src/services/api.js` | Refresh call uses the configured API origin instead of a relative URL |
| `src/pages/instructor/CreateCourse.jsx` | Uses the shared `api` client (Bearer token) |
| `src/pages/instructor/ManageCourse.jsx` | Uses the shared `api` client for all 9 calls |
| `src/components/common/LessonPlayer.jsx` | Uses the shared `api` client |
| `src/App.jsx` | Added `/forgot-password` and `/reset-password`; removed unused `ProtectedRoute` import |
| `src/pages/auth/ForgotPassword.jsx` | **New** — page the login link already pointed to |
| `src/pages/auth/ResetPassword.jsx` | **New** — page reset emails already linked to |
| `src/services/socket.js` | Uses `VITE_SOCKET_URL` with `VITE_API_URL` fallback |
| `src/pages/public/CourseList.jsx` | Guards missing `category`/`title` |
| `src/context/AuthContext.jsx` | Registration toast matches the auto-verified backend behaviour |
| `package.json` | Added `eslint-plugin-react-refresh` |
| `.env.example` | **New** |
| ~15 components/pages | Removed unused `React`/icon imports, escaped JSX entities, removed a stray tab |

---

## 4. Verified behaviour

Executed, not assumed:

**Automated (Jest + Supertest + in-memory MongoDB) — 34/34 passing**

- `GET /health` → 200
- Unknown route → JSON 404
- Registration: 201, bcrypt hash stored, clear text never persisted
- Duplicate registration → 400; weak password → 400 validation error
- Login: 200 with access + refresh tokens; wrong password → 401
- `GET /auth/me`: valid token 200, missing token 401, tampered token 401
- Refresh: rotates token, old token rejected afterwards, cookie fallback accepted
- RBAC: student blocked from `/admin/users` (403), admin allowed (200), student blocked from
  course creation (403)
- Courses: create (201, default `draft`, `isFree: true`), public list, keyword search,
  update/publish, 404 for unknown id
- Enrollment: succeeds once, second attempt 400 "Already enrolled"
- `/courses/enrolled` returns the course with `progress: 0`
- Lessons: create (201, attached to course), read by enrolled student
- Progress: mark complete → 100%, repeat does not duplicate, foreign lesson rejected (400)
- Quizzes: create, student view has no `correctAnswer`/`explanation`, grading correct
  (2 questions, 1 right → 50%), malformed payload 400
- Subscriptions: public plans endpoint 200
- Payments: checkout on a free course → 400 with a clear message
- Webhooks: unsigned Stripe payload → 400

**Manual boot verification (real `node server.js` process + real MongoDB)**

- Server starts, logs `MongoDB connected`, listens on the configured port
- `/health` returns 200 JSON
- `/api/subscriptions/plans` mounted
- Anonymous `/api/auth/me` → 401
- Register → login → access token issued
- Socket.IO rejects an invalid JWT (`Authentication error`)
- Socket.IO accepts a valid JWT (connection established)

**Frontend**

- `npm run build` → success, 158 modules, `dist/` emitted (JS ~423 kB, CSS ~47 kB)
- `npm run lint` → 0 errors, 7 warnings (all `react-hooks/exhaustive-deps` and one
  `react-refresh/only-export-components`)

---

## 5. Security review

Fixed:

- Lesson content now respects enrollment (H3).
- Refresh tokens rotate with a unique `jti` (H1).
- Webhook signature verification works again (C2).
- Cloudinary misconfiguration no longer masks provider errors.
- Password-reset responses no longer depend on SMTP reachability (H5).
- 16 advisories resolved by non-breaking upgrades; unused vulnerable dependency removed.

Reviewed and **not** changed (deliberate, documented instead):

1. **Tokens in `localStorage`** — access and refresh tokens are returned in the JSON body and
   stored in `localStorage`, so any XSS can exfiltrate them. httpOnly cookies are also set but are
   not the primary mechanism. Moving fully to cookies changes the auth contract and the frontend
   state model, which is out of scope for a recovery. *Recommendation: switch the client to the
   cookie flow and stop putting tokens in `localStorage`.*
2. **Error detail leakage** — most controllers return `error: error.message` in the payload.
   Helpful in development, noisy in production. *Recommendation: gate on `config.env`. The global
   error handler already gates its `stack`.*
3. **No CSRF token** — `csrfProtection` exists but is not used. Bearer-header auth is immune;
   the cookie flow relies on `sameSite: 'strict'`. *Recommendation: enable CSRF if cookies become
   the primary mechanism.*
4. **`xss-clean@0.1.4`** is deprecated/unmaintained. It works on Express 4 but should be replaced
   with `sanitize-html` or a maintained equivalent.
5. **CORS** allows `localhost:5173/5174` unconditionally in addition to `CLIENT_URL`. Harmless in
   production but should be environment-gated before a public launch.
6. **Draft courses are publicly listed** — `getCourses` intentionally does not filter on
   `status`; the frontend relies on this. *Recommendation: filter `status: 'published'` publicly
   and rely on `/courses/my-courses` for instructor views. This was left as-is to avoid changing
   visible behaviour.*
7. **Instructors can edit any course**, not just their own (`updateCourse`/`deleteCourse`/
   `createLesson` check the role only, with comments stating this is intended). Flagged for the
   owner to confirm; left unchanged.
8. **Rate limits** — auth is 5 attempts / 15 min per IP (successful requests excluded); global is
   100 / 15 min. Tune before launch if users share an IP.

Credential exposure: no `.env` file, key or token is tracked by git (`git ls-files` shows only
`.env.example`). No secrets were printed during this work.

---

## 6. Dependencies

- `npm audit fix` (no `--force`) upgraded patch/minor versions only: express 4.22.3,
  mongoose 8.24.11, axios 1.21.1, joi 17.13.9, ws 8.23.0, body-parser, path-to-regexp and others.
- Removed `uuid` (declared but never imported).
- Added `mongodb-memory-server` (dev only) for tests.
- Added `eslint-plugin-react-refresh` (dev, client).

Remaining advisories (require semver-major upgrades, **not** applied):

| Package | Severity | Fix version | Why deferred |
| --- | --- | --- | --- |
| `cloudinary` | high | 2.11.0 | Major bump of the media SDK; needs upload-path regression testing and real credentials to verify |
| `nodemailer` | high | 10.6.1 | Major bump; needs SMTP credentials to verify |
| `vite` | high | 8.3.8 | Major toolchain migration (5 → 8) |
| `react-router-dom` | moderate | 7.18.7 | Major API migration (6 → 7) |
| `esbuild` | moderate | via vite | Transitive of Vite |

Upgrading these blind would violate "do not indiscriminately upgrade"; each needs its own
regression pass.

---

## 7. External services

| Service | Status | Evidence |
| --- | --- | --- |
| MongoDB (Atlas) | **BLOCKED** | `MongooseServerSelectionError`: IP not whitelisted. Verified instead against in-memory MongoDB |
| OpenRouter AI | **NOT VERIFIED** | `OPENROUTER_API_KEY` is set, but no live call was made (it would spend the owner's credits). Error paths are unit-covered; success path is unverified |
| Cloudinary | **BLOCKED** | Credentials in `.env` are placeholders; a descriptive configuration error is now returned instead of a generic failure |
| Stripe | **BLOCKED** (partially) | Key is a placeholder. The free-course guard and unsigned-webhook rejection are covered; no real payment was attempted (correctly — never run real transactions) |
| Nodemailer / SMTP | **BLOCKED** | Placeholder credentials; the reset flow no longer 500s when SMTP is unavailable |
| Redis | **NOT APPLICABLE** | `connectRedis()` is commented out in `server.js` by design |
| Socket.IO | **PASSED** | Valid JWT connects, invalid JWT rejected, course-room authorization logic reviewed |

---

## 8. Setup steps required from the owner

1. **Whitelist this machine's IP** in MongoDB Atlas → Network Access (or point `MONGODB_URI` at a
   local `mongod`). Nothing in the app can be exercised against live data until this is done.
2. Provide real `CLOUDINARY_*` values to enable thumbnail/video uploads.
3. Provide real `EMAIL_*` values to enable password-reset email delivery.
4. Confirm whether paid courses/subscriptions are in scope; if so, supply real `STRIPE_*` keys and
   price IDs (test mode first).
5. Optionally run one OpenRouter request to confirm the AI key — say the word and I will run a
   single minimal call.

---

## 9. Remaining limitations

- Database-backed verification used an in-memory MongoDB; the production Atlas dataset was never
  read or written.
- No end-to-end browser test suite was added, and the UI was not clicked through. Frontend
  verification is the production build plus lint.
- AI, Cloudinary, Stripe and SMTP success paths are unverified (no usable credentials).
- 2 backend and 4 frontend advisories remain, all requiring major upgrades.
- Draft courses remain publicly visible (deliberate, see §5.6).
- Certificates are not implemented; older docs claimed they were.
- No frontend unit/component tests exist.
- **`package-lock.json` is git-ignored in both packages** (see `client/.gitignore` and
  `server/.gitignore`), so installs are not reproducible between machines and two developers can
  resolve different dependency trees. The lockfiles exist locally and were preserved, but
  *recommendation: remove that ignore rule and commit both lockfiles*.
- The repository was left in its pre-existing state of a **stopped interactive rebase** on a
  detached HEAD (`git status` reports `rebasing main`), with `SECURITY.md` deleted by that
  in-progress operation. No git history was rewritten, committed or reset during this work — that
  decision is left to you.

---

## 10. Reproduce the verification

```bash
cd server && npm install && npm test      # 34 tests, in-memory MongoDB
cd ../client && npm install
npm run lint                              # 0 errors
npm run build                             # production bundle
```

To run the app for real:

```bash
# after fixing MONGODB_URI / Atlas allowlist
cd server && npm run dev     # http://localhost:5000
cd client && npm run dev     # http://localhost:5173
```

---

## 11. Phase 2 — instructor ownership, ₹5 Razorpay enrollment, verification

This section covers the second pass: resource-ownership authorization, the Razorpay payment
integration, the security re-review, and everything that was actually executed.

### 11.1 Problems found and fixed

| # | Problem | Root cause | Fix |
| --- | --- | --- | --- |
| O1 | Any instructor could edit or delete **any** course | `updateCourse`/`deleteCourse` only checked `role === 'instructor'` | `middleware/ownership.middleware.js` + `requireCourseOwner` on PUT/DELETE/thumbnail |
| O2 | Any instructor could add/edit/delete lessons in any course | Same role-only check; comment even said "Any instructor or admin" | `requireLessonOwner` resolves lesson → parent course → owner |
| O3 | Any instructor could create/edit/delete quizzes in any course | Same | `requireCourseOwner` on create, `requireQuizOwner` on update/delete |
| O4 | `/courses/my-courses` returned **every** course to every instructor | `Course.find({})` | `{ instructor: req.user._id }` for instructors, `{}` for admins |
| O5 | Course analytics readable by non-owners | `getCourseOverview` had no ownership check | Owner-or-admin check added |
| O6 | Instructors could reassign a course or change its price | `findByIdAndUpdate(req.body)` mass assignment | Field allowlist on course, lesson and quiz updates |
| O7 | Public course page leaked lesson video URLs and quiz answer keys | `populate('lessons')`/`populate('quizzes')` in a public endpoint | Public :projection for lessons; `correctAnswer`/`explanation` stripped from quizzes |
| O8 | Anyone could self-register as **admin** | `role: role || 'student'` accepted any value | Only `student`/`instructor` accepted; admin provisioning stays out-of-band |
| O9 | Students could load quiz questions for courses they had not enrolled in | `getQuiz` only stripped answers | Enrollment check for students |
| O10 | Enrolling was free and bypassed payment | `POST /courses/:id/enroll` wrote the enrollment directly | Endpoint now returns `402 PAYMENT_REQUIRED`; only verified payments create enrollments |
| O11 | Announcement list always failed for enrolled students | `ObjectId[] .includes(string)` is always false | String comparison |
| O12 | CORS rejected `127.0.0.1` and turned the preflight into a 500 | Allowlist only contained `localhost`; rejection was `callback(new Error(...))` | Both spellings allowed in dev, prod restricted to `CLIENT_URL`, rejection no longer throws |
| P1 | No Indian payment path; courses reported as free | Only Stripe existed, at USD prices | Full Razorpay integration at a fixed ₹5 |
| P2 | Two competing enrollment paths | Stripe checkout + free enroll both wrote enrollments | Stripe course checkout deprecated (410); single fulfilment service |

### 11.2 Ownership matrix (enforced server-side)

| Actor | Own course | Other instructor's course | Any course |
| --- | --- | --- | --- |
| Instructor | full CRUD | `403` on update/delete/lessons/quizzes/analytics | — |
| Admin | full CRUD | full CRUD | full CRUD |
| Student | — | — | `403` on all writes; reads only enrolled content |

`404` is returned when the id does not exist or is malformed, so existence is not disclosed for
bogus ids. Cross-instructor access returns `403` because the resource is real and the caller is
authenticated.

### 11.3 Pricing

`server/src/config/pricing.js` is the single source of truth: `COURSE_PRICE_RUPEES = 5`,
`COURSE_PRICE_MINOR = 500`, `COURSE_CURRENCY = 'INR'`. No endpoint reads an amount from the request.
`Course.price` is set to 5 and `isFree` to false on create, and neither is client-writable.

### 11.4 Payments

Razorpay is the primary gateway; Stripe is retained for subscriptions only. The full lifecycle,
QR paths, verification rules, webhook events, schema and test matrix are documented in
`PAYMENT_INTEGRATION.md`.

Key guarantee: `services/enrollment.service.js` is the only code that creates an `Enrollment` from
a payment, and it claims the payment with a conditional status update so repeated or concurrent
callbacks fulfil exactly once.

### 11.5 Automated test results

```
Test Suites: 3 passed, 3 total
Tests:       82 passed, 82 total
```

- `tests/api.test.js` — 34 pre-existing tests, updated for payment-gated enrollment and the
  deprecated Stripe checkout
- `tests/ownership.test.js` — 23 tests: cross-instructor rejection on courses/lessons/quizzes,
  admin bypass, student rejection, scoped `/my-courses`, analytics scoping, announcement
  ownership, public-payload sanitization, blocked admin self-registration
- `tests/razorpay.test.js` — 25 tests: ₹5 enforcement, order/QR creation, QR activation fallback,
  attempt resumption, every verification rejection, pending/authorized never enrolling,
  idempotency, gateway-payment reuse, all webhook events, reconciliation, cancellation

The gateway is mocked at the service boundary; no network call or real transaction occurs.

### 11.6 Browser results (real Chromium, real API, in-memory MongoDB)

| Step | Result |
| --- | --- |
| Landing and login pages render | PASSED |
| Student login (`ravi@example.com`) | PASSED |
| `/courses` lists the seeded course | PASSED |
| Course page shows **₹5 one-time** + "Enroll Now · ₹5" | PASSED |
| Enroll → `/course/:id/payment`, summary shows ₹5 | PASSED |
| Payment request with no Razorpay keys | PASSED — `503` with explicit message, retry offered |
| Instructor dashboard shows only own course (1 of 1) | PASSED |
| Admin dashboard: 3 users, 1 published course, 1 instructor | PASSED |
| Complete a real ₹5 payment / see the live QR | **BLOCKED** — no Razorpay credentials |

### 11.7 External service status

| Service | Status | Evidence |
| --- | --- | --- |
| MongoDB Atlas | **BLOCKED** | `MongooseServerSelectionError`, IP not allowlisted. All DB work used `mongodb-memory-server`. |
| Razorpay | **BLOCKED** | No `RAZORPAY_KEY_ID`/`SECRET` in `server/.env`; endpoint returns a clean 503. Signature/amount/order logic covered by tests with a mocked gateway. |
| Razorpay UPI QR (`upi_qr`) | **BLOCKED** | On-demand account feature; unconfirmed. Fallback path implemented and tested. |
| Stripe | **BLOCKED** | Placeholder key. Course checkout intentionally disabled (410); unsigned webhook still rejected. |
| Cloudinary | **BLOCKED** | Placeholder credentials → descriptive "not configured" error. |
| Nodemailer | **BLOCKED** | Placeholder SMTP; reset request returns 200 regardless. |
| OpenRouter | **NOT VERIFIED** | Key present; no live call was made (it spends the owner's credits). |
| Socket.IO | **PASSED** | Real handshake: invalid JWT rejected, valid JWT accepted. |

### 11.8 Files added in this phase

Backend: `config/pricing.js`, `middleware/ownership.middleware.js`, `services/razorpay.service.js`,
`services/enrollment.service.js`, `controllers/razorpay.controller.js`,
`controllers/razorpayWebhook.controller.js`, `tests/{ownership,razorpay}.test.js`,
`tests/helpers/testServer.js`, `tests/setup-env.js`, `tests/_devstack.mjs`, `tests/_seed.mjs`.

Frontend: `pages/student/CoursePayment.jsx`, `vercel.json`.

Docs: `PAYMENT_INTEGRATION.md`, `DEPLOYMENT.md`.

Modified: `app.js` (CORS), `routes/{course,lesson,quiz,payment,webhook}.routes.js`,
`controllers/{course,lesson,quiz,payment,analytics,announcement,auth}.controller.js`,
`models/Payment.js`, `config/config.js`, `jest.config.js`, `client/src/App.jsx`,
`client/src/pages/public/{CourseDetail,CourseList}.jsx`, both `.env.example` files, `README.md`.

### 11.9 Remaining blockers (owner action)

1. Atlas → Network Access → allowlist this machine (or provide a local `mongod` URI).
2. Razorpay → API Keys → set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (test keys first), plus a
   webhook secret; then complete one test-mode ₹5 payment.
3. Optional: ask Razorpay Support to activate **UPI QR Codes (`upi_qr`)** for native single-use QR
   images.
4. Cloudinary, SMTP, Stripe and (optionally) OpenRouter credentials.
5. Commit both `package-lock.json` files (currently git-ignored) for reproducible installs.

### 11.10 Security limitations that remain by design

- Access tokens are kept in `localStorage`, so an XSS payload could read them. Moving to
  `httpOnly` cookies needs CSRF tokens plus a full retest of login/refresh/logout and is not done.
- `GET /api/courses` still lists drafts; it is not filtered by `status` (pre-existing behaviour,
  preserved to avoid emptying the catalogue).
- `instructorApproved` is not enforced on course creation; any self-registered instructor can
  publish immediately. Admin approval UI exists but does not gate writes.
- Course deletion leaves lessons/quizzes behind (no cascade), as before.
- Razorpay accepts payments only after live/test keys are configured; nothing about the flow is
  simulated in production code.
---

## 12. Phase 3 — selective rollback of the payment, subscription and email integrations

This phase removes the Razorpay and Stripe payment/subscription code and the Nodemailer/SMTP
email service, and restores direct free enrollment. Everything else from §10 and §11 (ownership
authorization, authentication fixes, sanitized public payloads, quiz/progress handling, AI and
Socket.IO) is untouched. `PAYMENT_INTEGRATION.md` was deleted; §11.3–11.4 and §11.7 are superseded
by this section and kept only as history.

### 12.1 What was removed

| Area | Removed |
| --- | --- |
| Razorpay | SDK dependency, service, controllers, routes, webhook handler, order + QR creation, signature/status verification, reconciliation, cancel/retry, `razorpay` env vars, tests, payment page |
| Stripe | SDK dependency (server and client), `payment.service.js`, Stripe webhook controller, subscription controller/routes, subscription plans UI/API, checkout session, course-checkout endpoint |
| Email | `email.service.js` (verification, welcome, password-reset, enrollment templates), SMTP config, `EMAIL_*` variables, nodemailer dependency, forgot/reset-password endpoints and pages |
| Data models | `Payment`, `Subscription` models; `User.subscription`, `User.passwordResetToken/Expires`, `Enrollment.payment` fields |
| Analytics | `GET /api/analytics/admin/revenue`, revenue and subscription counters in the admin overview |
| Tests | `tests/razorpay.test.js` (25 tests) and the Stripe/subscription cases in `tests/api.test.js` |

### 12.2 What was restored

`POST /api/courses/:id/enroll` creates the enrollment directly again:

1. the JWT identifies the student (`401` without a token, `403` for instructor/admin accounts);
2. a lookup plus the unique `{ student, course }` index reject duplicates (`400`, `E11000`
   mapped to the same response);
3. the course id is mirrored on `User.enrolledCourses` and `Course.enrollmentCount` is incremented;
4. the course appears in `GET /api/courses/enrolled` / **My Courses** and its lessons, videos,
   quizzes and progress work under the existing enrollment checks.

Course cards/details show **Free enrollment** with no price, no QR, no checkout and no subscription
navigation. Course create/update still force `isFree: true` and `price: 0`, and `price` stays
excluded from the instructor-writable allowlist.

### 12.3 Preserved unchanged

Instructor ownership middleware (`ownsCourse`, `requireCourseOwner`, `requireLessonOwner`,
`requireQuizOwner`, `requireAnnouncementOwner`), admin bypass, JWT access/refresh rotation with
reuse rejection, bcrypt hashing, RBAC, protected routes, error handling, course/lesson/quiz/
announcement CRUD, publishing, search and filtering, student dashboards, lesson and quiz players,
progress tracking, flashcards, AI assistant, instructor analytics, admin moderation, MongoDB,
Cloudinary, OpenRouter and Socket.IO.

### 12.4 Environment and dependencies

- Removed from `server/.env.example`: `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`,
  `EMAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`,
  `STRIPE_MONTHLY_PRICE_ID`, `STRIPE_YEARLY_PRICE_ID`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
  `RAZORPAY_WEBHOOK_SECRET`.
- Removed from `client/.env.example`: `VITE_STRIPE_PUBLISHABLE_KEY`.
- Removed from `server/package.json`: `razorpay`, `stripe`, `nodemailer`.
- Removed from `client/package.json`: `@stripe/stripe-js`, `@stripe/react-stripe-js`.
- Existing `.env` files were not modified or printed; leftover gateway/SMTP entries in a local
  `.env` are now simply unread.

### 12.5 Database impact

No migration and no deletion of data. The `payments` and `subscriptions` collections are left in
place untouched (existing documents are historical); their Mongoose models were deleted, so the
application no longer reads or writes them. Users, courses, lessons, enrollments, quizzes,
progress, announcements, discussions and flashcards are unchanged.

### 12.6 Test results

```
Test Suites: 2 passed, 2 total
Tests:       58 passed, 58 total
```

- `tests/api.test.js` — direct enrollment (201), duplicate rejection (400), unauthenticated
  enrollment (401), non-enrolled lesson access (403), plus the previously covered auth, RBAC,
  course, lesson, progress, quiz and removed-route assertions.
- `tests/ownership.test.js` — 23 ownership/authorization tests, unchanged except the price and
  `enrollmentPrice` expectations that no longer exist.

Client: `npm run lint` (0 errors) and `npm run build` both pass.

### 12.7 Remaining issues

- Password recovery by email is gone. There is no in-app way for a user to reset a forgotten
  password; an administrator must update it directly in the database. No insecure alternative was
  added.
- Historical `payments` / `subscriptions` documents remain in any database that had them. They are
  inert; drop them manually only if you are certain you never need the records.
- `Course.price` / `Course.isFree` fields still exist for old documents but no price is displayed
  or charged.
- Atlas connectivity and Cloudinary/OpenRouter credentials remain owner-supplied (see §11.7).

### 12.8 Runtime verification (real API, real Chromium)

The API was restarted from `server/` against the in-memory MongoDB stack and the seeded demo data,
then exercised twice: once with a 25-check HTTP script and once in the Local browser.

| Check | Result |
| --- | --- |
| Health, student/instructor/admin login | PASSED |
| `GET /courses` payload has no `enrollmentPrice` | PASSED |
| `POST /courses/:id/enroll` → `201`, duplicate → `400`, instructor → `403` | PASSED |
| Enrolled course appears in `/courses/enrolled`, lesson `200`, progress `200` | PASSED |
| `my-courses` scoped to the instructor; admin can update; student `403` | PASSED |
| `/payments`, `/subscriptions`, `/analytics/admin/revenue`, `/auth/forgot-password`, `/webhooks/stripe` → `404` | PASSED |
| Refresh-token rotation | PASSED |
| Browser: login page has no "Forgot password?" link | PASSED |
| Browser: catalogue card shows **Free** (no ₹5) | PASSED |
| Browser: course page shows **Free enrollment** + **Enroll Now**, no price or payment text | PASSED |
| Browser: Enroll Now → button becomes **Enrolled**, course appears in **My Courses** | PASSED |
| Browser: instructor dashboard (1 course, analytics) and admin dashboard (4 users, 1 course, no revenue card) | PASSED |
| Console: no errors (only React Router v7 future-flag warnings) | PASSED |
| Socket.IO: authenticated connect + `join:course` for an enrolled student | PASSED |
| OpenRouter AI call | NOT RUN — a live call spends the owner's credits |
