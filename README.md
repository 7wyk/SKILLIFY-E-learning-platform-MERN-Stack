# Skillify — E-Learning Platform

Full-stack MERN e-learning platform with role-based dashboards (student / instructor / admin),
video lessons, quizzes, progress tracking, AI study tools and real-time course discussions.

This README documents the code as it exists today. For the recovery work that was done on this
project (bugs found and fixed, tests, remaining limitations) see
[`PROJECT_AUDIT_REPORT.md`](./PROJECT_AUDIT_REPORT.md).

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Installation](#installation)
- [Environment setup](#environment-setup)
- [Database setup](#database-setup)
- [Running locally](#running-locally)
- [Available scripts](#available-scripts)
- [Testing](#testing)
- [API reference](#api-reference)
- [Third-party integrations](#third-party-integrations)
- [Security](#security)
- [Deployment](#deployment)
- [Known limitations](#known-limitations)

---

## Features

### Public

- Landing, About and Contact pages
- Course catalogue with keyword search
- Course detail page with syllabus (lessons + quizzes)
- Register / login with JWT access and refresh tokens

### Students

- Enroll in courses (enrollment is free)
- My Courses with per-course progress bars
- Full-screen lesson player with sidebar navigation, prev/next
- Lesson summary, resources and course discussion (post, reply, like)
- Progress tracking; a lesson is marked complete when its video ends
- Quizzes with server-side grading and instant feedback
- AI lesson assistant and AI-generated flashcards per lesson
- Personal analytics (courses, hours, streak, recent activity)

### Instructors

- Dashboard with per-course analytics
- Create / edit / delete courses, upload thumbnails
- Add, edit, delete lesson metadata and upload lesson videos
- Publish courses
- Quiz builder with manual entry or AI question generation
- AI flashcard generation from lesson content
- Analytics: enrollment, engagement, quiz and lesson performance

### Admins

- Platform overview stats (users, courses, enrollments)
- User management (search, filter, change role, block/unblock)
- Instructor approvals
- Course moderation (publish/unpublish, delete)

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS 3, Chart.js, react-hot-toast, react-icons |
| Backend | Node.js (ESM), Express 4, Mongoose 8 |
| Database | MongoDB (Atlas or local) |
| Auth | JWT access + refresh tokens (Bearer header and httpOnly cookies), bcrypt |
| Real-time | Socket.IO 4 (authenticated course rooms) |
| AI | OpenRouter chat completions (`deepseek/deepseek-chat`) |
| Media | Cloudinary (authenticated video + image uploads) |
| Cache | Redis (optional, currently disabled at startup) |
| Tests | Jest + Supertest + mongodb-memory-server |

---

## Project structure

```
skillify/
├── client/                         # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/              # AdminStats, UserManagement, InstructorApprovals, CourseModeration
│   │   │   ├── common/             # LessonPlayer
│   │   │   ├── instructor/         # FlashcardGenerator
│   │   │   ├── layout/             # Navbar, Footer, InstructorLayout
│   │   │   ├── student/            # LessonAssistant
│   │   │   └── ui/                 # Button, Card, Input
│   │   ├── context/                # AuthContext
│   │   ├── pages/
│   │   │   ├── admin/              # AdminDashboard
│   │   │   ├── auth/               # Login, Signup
│   │   │   ├── instructor/         # Dashboard, CreateCourse, ManageCourse, QuizEditor, QuizList
│   │   │   ├── public/             # Landing, CourseList, CourseDetail, About, Contact
│   │   │   └── student/            # Dashboard, MyCourses, LessonPage, QuizPlayer
│   │   ├── routes/                 # RoleRoute
│   │   ├── services/               # api (axios), auth.service, socket
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── vite.config.js
└── server/                         # Express API
    ├── src/
    │   ├── config/config.js        # Env loading
    │   ├── controllers/            # auth, course, lesson, quiz, progress, analytics, admin,
    │   │                           # announcement, discussion, aiAssistant, flashcard, video
    │   ├── middleware/             # auth, rbac, security, validation, aiRateLimit
    │   ├── models/                 # User, Course, Lesson, Enrollment, Quiz, Progress,
    │   │                           # Flashcard, Discussion, Announcement
    │   ├── routes/                 # One router per controller
    │   ├── services/               # aiAssistant, storage, video, redis
    │   ├── utils/                  # jwt.util
    │   ├── app.js                  # Express app + middleware + route mounting
    │   └── socket.js               # Socket.IO setup and handlers
    ├── tests/                      # Jest + Supertest suites (api, ownership)
    ├── server.js                   # HTTP + Socket.IO bootstrap
    └── .env.example
```

---

## Requirements

- Node.js 18+ (verified on Node 24)
- npm 9+
- MongoDB: a local server **or** a MongoDB Atlas cluster whose *Network Access* list includes
  the IP you run the API from

---

## Installation

Install the two packages separately:

```bash
cd server && npm install
cd ../client && npm install
```

---

## Environment setup

Both apps read their configuration from a `.env` file that is **not** committed.
Copy the templates and fill in real values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

`server/.env` (see `server/.env.example` for the full list):

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | yes | `development` / `production` |
| `PORT` | yes | API port, default `5000` |
| `CLIENT_URL` | yes | Frontend origin, the only allowed CORS origin in production |
| `MONGODB_URI` | yes | Local or Atlas connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | yes | Long random strings, **different from each other** |
| `JWT_ACCESS_EXPIRE` / `JWT_REFRESH_EXPIRE` | no | Defaults `15m` / `7d` |
| `OPENROUTER_API_KEY` | for AI | Lesson assistant, flashcards, quiz generation |
| `CLOUDINARY_CLOUD_NAME` / `API_KEY` / `API_SECRET` | for uploads | Thumbnails and lesson videos |
| `REDIS_URL` | optional | Redis is present but `connectRedis()` is commented out in `server.js` |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX_REQUESTS` | no | Defaults 15 min / 100 requests |

`client/.env`:

| Variable | Notes |
| --- | --- |
| `VITE_API_URL` | API origin **without** `/api` (e.g. `http://localhost:5000`). `api.js` appends `/api`. |
| `VITE_SOCKET_URL` | Optional; falls back to `VITE_API_URL` |

> Do not append `/api` to `VITE_API_URL` — the axios client already adds `/api`, and doing so
> produces `/api/api/...` 404s.

---

## Database setup

**Option A — local MongoDB**

```bash
# with a system mongod running on the default port
MONGODB_URI=mongodb://localhost:27017/skillify
```

**Option B — MongoDB Atlas**

1. Create a cluster and a database user.
2. In *Network Access*, add your current IP (or `0.0.0.0/0` for short-lived development).
3. Use the SRV connection string in `MONGODB_URI`.

The API exits on startup if MongoDB cannot be reached; the error message tells you whether to
check the URI or the Atlas allowlist. No migration step is needed — Mongoose creates collections
and indexes on first use.

To make a user an admin, update their `role` in the database:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

---

## Running locally

Two terminals:

```bash
# terminal 1 — API on http://localhost:5000
cd server
npm run dev

# terminal 2 — frontend on http://localhost:5173
cd client
npm run dev
```

Health check: `GET http://localhost:5000/health` →
`{ "success": true, "message": "Server is running", "timestamp": "..." }`

Vite proxies `/api` to `http://localhost:5000`, but the frontend calls the absolute
`VITE_API_URL` by default, so the proxy is only a fallback.

---

## Available scripts

**server**

| Command | Description |
| --- | --- |
| `npm start` | Start the API |
| `npm run dev` | Start with nodemon |
| `npm test` | Jest + Supertest (in-memory MongoDB, no external DB needed) |
| `npm run test:watch` | Jest in watch mode |

**client**

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Production build to `client/dist` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint (`src`, js/jsx) |

---

## Testing

```bash
cd server
npm test
```

Two suites boot the real Express app (`src/app.js`) against an in-memory MongoDB provided by
`mongodb-memory-server`, so they never touch your Atlas data:

- `tests/api.test.js` — health/404, registration and password hashing, login, `GET /auth/me`,
  token rejection (missing and tampered), refresh rotation (including reuse and the cookie
  fallback), validation, RBAC, course CRUD, keyword search, direct (free) enrollment, duplicate
  enrollment rejection, lesson access (enrolled vs. not enrolled), progress (double-completion and
  cross-course rejection), quiz grading and answer hiding, and assertions that the removed
  payment/subscription/webhook/password-recovery routes are gone.
- `tests/ownership.test.js` — instructor A vs instructor B on courses, lessons and quizzes,
  admin bypass, student rejection, per-instructor `/my-courses`, analytics scoping, announcement
  ownership, public-payload sanitization, and blocked admin self-registration.

No network call leaves the process and no real money is involved.

Current result: **58 tests passing** (2 suites).

There is no frontend unit-test setup in this project. Frontend verification is the production
build plus lint, and manual browser checks.

---

## API reference

All routes are prefixed with `/api`. Responses use `{ success, data | message }`.

### Auth — `/api/auth`

| Method | Path | Access |
| --- | --- | --- |
| POST | `/register` | Public |
| POST | `/login` | Public |
| POST | `/refresh-token` | Public (body or cookie) |
| POST | `/verify-email` | Public |
| POST | `/logout` | Private |
| GET | `/me` | Private |

### Courses — `/api/courses`

| Method | Path | Access |
| --- | --- | --- |
| GET | `/` | Public (`?search=&sort=&page=&limit=`) |
| GET | `/my-courses` | Instructor / Admin |
| GET | `/enrolled` | Private |
| GET | `/:id` | Public |
| POST | `/:id/enroll` | Student (free) |
| POST | `/` | Instructor / Admin |
| PUT | `/:id` | Instructor / Admin |
| DELETE | `/:id` | Instructor / Admin |
| POST | `/:id/thumbnail` | Instructor / Admin (multipart `thumbnail`) |

### Lessons — `/api/lessons` (all private)

| Method | Path | Access |
| --- | --- | --- |
| GET | `/:lessonId` | Enrolled / Instructor / Admin (or free-preview lesson) |
| POST | `/` | Instructor / Admin |
| PUT | `/:id` | Instructor / Admin |
| DELETE | `/:id` | Instructor / Admin |
| POST | `/:lessonId/video` | Instructor / Admin (multipart `video`) |
| GET | `/:lessonId/access` | Enrolled / Instructor / Admin (signed URL) |

### Quizzes — `/api/quizzes`

| Method | Path | Access |
| --- | --- | --- |
| POST | `/generate-ai` | Instructor / Admin |
| POST | `/` | Instructor / Admin |
| GET | `/:id` | Private (answers stripped for students) |
| PUT | `/:id` | Instructor / Admin |
| DELETE | `/:id` | Instructor / Admin |
| POST | `/:id/submit` | Private |

### Progress — `/api/progress`

| Method | Path | Access |
| --- | --- | --- |
| GET | `/:courseId` | Private |
| POST | `/:courseId/lessons/:lessonId/complete` | Private |

### Analytics — `/api/analytics`

`GET /instructor`, `GET /student/overview`, `GET /student/progress`,
`GET /student/achievements`, `GET /admin/overview`, `GET /admin/users`,
`GET /admin/courses`, `GET /course/:courseId/overview`, `GET /course/:courseId/engagement`,
`GET /course/:courseId/performance`.

### AI — `/api/ai-assistant`, `/api/ai/flashcards`

| Method | Path | Access |
| --- | --- | --- |
| POST | `/ai-assistant/ask` | Private (students must be enrolled; 10 req/hour) |
| POST | `/ai/flashcards/generate` | Instructor / Admin |
| POST | `/ai/flashcards/save` | Instructor / Admin |
| GET | `/ai/flashcards/lesson/:lessonId` | Private |

### Discussions — `/api/discussions`

`POST /`, `GET /course/:courseId`, `GET /:id/replies`, `PUT /:id`, `DELETE /:id`,
`POST /:id/like`, `POST /:id/pin`, `POST /:id/resolve`.

### Announcements — `/api/announcements`

`POST /`, `GET /course/:courseId`, `PUT /:id`, `DELETE /:id`, `POST /:id/read`.

### Admin — `/api/admin`

`GET /users`, `PUT /users/:id/role`, `PUT /users/:id/status`, `GET /instructors/pending`,
`POST /instructors/:id/approve`, `POST /instructors/:id/reject`, `GET /courses`,
`PUT /courses/:id/unpublish`, `DELETE /courses/:id`, plus the `analytics/*` routes above.

### Users — `/api/users`

`PUT /profile`, `PUT /change-password`.

### Video — mounted on `/api`

`POST /videos/upload`, `PUT /lessons/:id/video`, `GET /videos/stream/:lessonId`.

### Enrollment — `POST /api/courses/:id/enroll`

Skillify has no payment provider. Every course is free: an authenticated student calls this
endpoint and the server creates the `Enrollment` directly, mirrors the course id on
`User.enrolledCourses` and increments `Course.enrollmentCount`.

- A second call for the same course returns `400` ("already enrolled"); the unique
  `{ student, course }` index on `Enrollment` is the real guard under concurrency.
- Instructors and admins cannot use this route (`403`); it is for students.
- Lessons and videos stay private: `GET /lessons/:lessonId` and
  `GET /lessons/:lessonId/access` require an active enrollment (or the course instructor/admin),
  except lessons explicitly marked as a free preview.
- There is no payment, order, QR code, checkout, subscription or webhook endpoint.

---

## Third-party integrations

| Integration | Where | Requires credentials |
| --- | --- | --- |
| OpenRouter | `server/src/services/aiAssistant.service.js` | `OPENROUTER_API_KEY` |
| Cloudinary | `storage.service.js`, `video.service.js` | `CLOUDINARY_*` |
| Redis | `redis.service.js` (not connected at boot) | `REDIS_URL` |
| Socket.IO | `server/src/socket.js`, `client/src/services/socket.js` | none |

Without Cloudinary credentials, uploads return a descriptive "Cloudinary is not configured"
error. Without an OpenRouter key, AI endpoints return a configuration error. Both are surfaced to
the UI as toast messages rather than crashes.

---

## Security

- Passwords hashed with bcrypt (cost 12) and never returned by the API
- JWT access tokens (15 min) + rotating refresh tokens stored per user, with a unique `jti`
- Refresh tokens delivered both in the body and as `httpOnly` cookies
- `helmet` security headers, CORS allowlist, global and per-route rate limiting
- `express-mongo-sanitize` and `xss-clean` on all input
- AI, discussion and auth routes have dedicated rate limits
- Role checks on every privileged route, plus **resource ownership**: an instructor can only
  edit/delete their own courses, lessons and quizzes (enforced by
  `server/src/middleware/ownership.middleware.js`, admins bypass, cross-instructor access → `403`)
- Mass-assignment guards: update endpoints accept an allowlist of fields, so a course owner cannot
  reassign `instructor`, change `price` or inflate `enrollmentCount`
- Public course payloads strip lesson video URLs and quiz `correctAnswer`/`explanation`
- Self-registration can only create `student`/`instructor` accounts (never `admin`)
- Enrollment is authorized server-side: the student identity comes from the JWT, duplicates are
  rejected by a unique index, and only enrolled students (or the course owner/admin) can read
  lesson content or obtain a signed video URL
- Ownership checks on announcements and discussions
- Secrets live only in untracked `.env` files (both packages git-ignore `.env`)

Remaining dependency advisories are listed in the audit report.

---

## Deployment

Backend on **Render**, frontend on **Vercel**. Full step-by-step instructions, required environment
variables and post-deploy checks are in [`DEPLOYMENT.md`](DEPLOYMENT.md).

1. Set `NODE_ENV=production`, a production `MONGODB_URI`, and distinct strong JWT secrets.
2. Set `CLIENT_URL` to the deployed frontend origin — in production it is the only accepted CORS
   origin.
3. Build the frontend: `cd client && npm run build`.
4. The API listens on `$PORT` and needs no build step and no gateway or SMTP credentials.
5. Because the frontend authenticates with a Bearer token from `localStorage`, the API can live on
   a different origin than the static site as long as `CLIENT_URL` matches.

---

## Known limitations

- There is no payment, subscription or email-sending integration. Courses are free and enrollment
  is immediate; password recovery by email is not available, so an administrator must reset a
  forgotten password directly in the database.
- Redis caching is implemented but not started (`connectRedis()` is commented out in `server.js`).
- There is no certificate generation, despite mentions in older documentation.
- `GET /api/courses` returns every course regardless of `status`; drafts are visible in the
  public catalogue.
- Email verification is auto-completed at registration, so no verification step is required.
- No frontend unit/component test suite.
