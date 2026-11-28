# Skillify

**A full-stack MERN learning platform with role-based dashboards, server-authorized course delivery, real-time course discussions, and AI-assisted study tools.**

Skillify is a production-shaped e-learning application built with React, Express, MongoDB, and Socket.IO. Students discover and enroll in free courses, watch access-controlled video lessons, take auto-graded quizzes, and track progress. Instructors author courses, lessons, and quizzes, and read per-course analytics. Administrators moderate users, instructor applications, and the course catalogue.

The project is deliberately scoped as a real application rather than a UI demo: authorization, resource ownership, enrollment checks, media delivery, validation, rate limiting, and automated API tests are implemented on the server.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&logoColor=white)
![Tests](https://img.shields.io/badge/tests-58_passing-brightgreen)
![License](https://img.shields.io/badge/license-not_specified-lightgrey)

---

## Table of Contents

- [1. Project Overview](#1-project-overview)
- [2. Key Features](#2-key-features)
- [3. Technology Stack](#3-technology-stack)
- [4. System Architecture](#4-system-architecture)
- [5. Project Directory Structure](#5-project-directory-structure)
- [6. Database Architecture and Data Modeling](#6-database-architecture-and-data-modeling)
- [7. System Design](#7-system-design)
- [8. Application Workflows](#8-application-workflows)
- [9. Backend Request Lifecycle and API Pipeline](#9-backend-request-lifecycle-and-api-pipeline)
- [10. API Documentation Overview](#10-api-documentation-overview)
- [11. Authentication and Security Architecture](#11-authentication-and-security-architecture)
- [12. Real-Time Communication Architecture](#12-real-time-communication-architecture)
- [13. AI Integration Architecture](#13-ai-integration-architecture)
- [14. Installation and Local Development](#14-installation-and-local-development)
- [15. Environment Variables](#15-environment-variables)
- [16. Testing and Code Quality](#16-testing-and-code-quality)
- [17. Deployment Architecture](#17-deployment-architecture)
- [18. Development Pipeline](#18-development-pipeline)
- [19. Roadmap and Future Improvements](#19-roadmap-and-future-improvements)
- [20. Contribution Guidelines](#20-contribution-guidelines)
- [21. License and Acknowledgements](#21-license-and-acknowledgements)
- [22. Known Limitations](#22-known-limitations)

---

## 1. Project Overview

### What Skillify is

Skillify is a two-application monorepo:

| Application | Path | Responsibility |
| --- | --- | --- |
| Web client | `client/` | React single-page application for public pages, student learning, instructor authoring, and administration |
| API server | `server/` | Express REST API, MongoDB persistence, Socket.IO gateway, Cloudinary media handling, OpenRouter AI calls |

The client and server are independently installed and run. The browser talks to the API over HTTP and Socket.IO; the server owns all authorization decisions.

### The problem it addresses

Most tutorial e-learning projects stop at CRUD screens. That leaves the hard parts unsolved: who may edit a course, who may watch a lesson, how video URLs are protected, how quiz answers stay hidden, and how progress is computed consistently. Skillify implements those rules in middleware and controllers so the API remains correct even if the frontend is bypassed.

### Objectives

- Provide one platform with three distinct, enforced roles: **student**, **instructor**, **admin**.
- Deliver course content only to enrolled students, the owning instructor, or an administrator.
- Keep media private by issuing short-lived signed Cloudinary URLs instead of storing public video links.
- Compute progress from server-side records, not client-reported state.
- Offer AI assistance grounded in lesson content, with rate limits and sanitized output.
- Keep the catalogue free and enrollment immediate — there is no payment, subscription, or email pipeline in this codebase.

### Target users

| Role | Primary needs | What Skillify provides |
| --- | --- | --- |
| Student | Find courses, learn, practise, measure progress | Catalogue, free enrollment, protected lesson player, quizzes, AI tutor, dashboard and progress |
| Instructor | Publish structured courses and understand uptake | Course/lesson/quiz authoring, video and thumbnail upload, per-course analytics, AI quiz and flashcard generation |
| Administrator | Govern the platform | User search and role/status changes, instructor approvals, course moderation, platform analytics |

### How it improves the learning experience

- **Zero-friction access.** Enrollment is a single authenticated request; no checkout or external redirect.
- **Continuity.** A progress record per student per course drives "My Courses" percentages and dashboard activity.
- **Context-aware help.** The AI assistant answers questions using the current lesson's own title, description, and notes.
- **Immediate feedback.** Quizzes are graded on the server and results are returned with per-question correctness.
- **Live classroom feel.** Course rooms carry discussion messages and announcements over authenticated WebSockets.

---

## 2. Key Features

Every item below maps to code in this repository. Features that exist only as database fields or unused helpers are not listed as user-facing features.

### Student functionality

- Browse the public catalogue and filter it by title or category in the UI; the catalogue API also supports server-side filters, full-text search, sorting, and pagination.
- View a course detail page with description, learning outcomes, lesson list, quizzes, and duration.
- Enroll in any course for free with one click; already-enrolled state and progress are reflected on the page.
- **My Courses** lists enrolled courses with per-course completion percentage.
- Full-screen lesson player with course sidebar, previous/next navigation, and a completed state.
- Lesson summary, notes, linked resources, and a course discussion tab with posts, replies, and likes.
- Progress is recorded when a lesson video ends.
- Quiz player with per-question options, submission, score, pass/fail, and a per-question review built from the returned results.
- AI lesson assistant available from the lesson page.
- Student dashboard: enrolled courses, completed courses, estimated learning hours, streak, and recent activity.
- Real-time announcement notification while the dashboard is open.

### Instructor functionality

- Instructor dashboard listing only the caller's own courses, with analytics cards and top courses.
- Create, edit, publish, and delete courses; upload a course thumbnail.
- Create, edit, set the order of, publish, and delete lessons; mark a lesson as a free preview; upload lesson video.
- Quiz builder with manual question entry and AI question generation from a topic.
- AI flashcard generation from lesson content, review before saving, and persistence per lesson.
- Per-course analytics: enrollment counts, progress, engagement, quiz performance, and lesson completion (API).
- Course announcements API with real-time broadcast to the course room.

### Administrator functionality

- Platform overview: user totals by role, growth windows, course totals by status, and enrollment totals.
- User management: paginated search, role filter, status filter, role changes, block/unblock.
- Instructor approval queue: list pending instructors, approve, or reject.
- Course moderation: list and filter all courses, change publication status, force delete.
- Platform analytics endpoints for user growth and course performance.

### Course management

- Courses are created in `draft` status and become `published` when the owner or an admin sets that status; the first publication timestamp is recorded.
- Ownership is derived from `Course.instructor`, which is always set from the authenticated user at creation and cannot be reassigned through the update endpoint.
- Updates accept an explicit allowlist of fields, so counters, ratings, and ownership cannot be mass-assigned.
- Deleting a course deletes the course document; related lessons and quizzes are not cascaded by the API.

### Lesson management

- Lessons belong to exactly one course and carry an explicit `order` used for sorting.
- Lesson updates accept an allowlist that excludes `course`, preventing content from being moved into a course the instructor does not own.
- Videos are uploaded to Cloudinary as `authenticated` assets; only a Cloudinary public id is stored.
- Deleting a lesson removes it from the parent course and attempts to delete its Cloudinary asset.

### Quiz management

- Quizzes belong to a course and optionally to a lesson.
- Each question has options, a correct-answer index, an optional explanation, and points.
- Quiz settings include passing score, time limit, attempts allowed, question shuffling, and answer visibility.
- Students never receive `correctAnswer` or `explanation` from the quiz read endpoint.
- AI generation produces validated multiple-choice questions with exactly four options.

### Enrollment and progress tracking

- Enrollment is free and immediate: `POST /api/courses/:id/enroll` creates an `Enrollment` document for the authenticated student.
- Duplicate enrollment is rejected twice over: an explicit existence check and a unique compound index on `{ student, course }`.
- The enrollment is mirrored onto `User.enrolledCourses` and increments `Course.enrollmentCount`.
- Progress is stored per `{ user, course }` with a unique index.
- Completion percentage is computed over lessons **plus** passed quizzes; the record is marked complete at 100%.

### AI-powered features

- Lesson assistant that answers a student question using the lesson's own content.
- Flashcard generation for instructors from lesson content.
- Quiz question generation for instructors from a topic.
- Server-side rate limiting (10 AI requests per hour per user), output sanitization, retry with backoff, and typed error mapping.

### Flashcards

- Generated flashcards contain a question and answer, are sanitized, and can be reviewed before saving.
- Saving replaces the instructor's previous set for that lesson and stores the author.
- Saved flashcards are readable per lesson by authenticated users.

### Real-time communication

- Authenticated Socket.IO handshake using the JWT access token.
- Per-course rooms with server-side membership checks (owner, enrolled student, or admin).
- Live discussion create/update/delete/like events and announcement create/update/delete events.
- Typing indicators relayed to a course room by the server.

### Authentication and authorization

- Registration and login with bcrypt password hashing.
- Short-lived JWT access tokens and rotating refresh tokens with a unique `jti`.
- Refresh tokens accepted from the request body or an `httpOnly` cookie, rotated atomically, and revocable on logout.
- Role-based route guards on the API and role-aware route guards in the client.
- Resource-ownership middleware for courses, lessons, quizzes, and announcements.

---

## 3. Technology Stack

| Category | Technology | Version | Purpose |
| --- | --- | --- | --- |
| Frontend | React | 18 | Component-based UI |
| Build tool | Vite | 5 | Dev server, HMR, production bundling |
| Routing | React Router | 6 | Client-side routes and guarded layouts |
| Styling | Tailwind CSS | 3 | Utility-first responsive styling |
| HTTP client | Axios | 1 | Central API client with interceptors |
| Charts | Chart.js + react-chartjs-2 | 4 / 5 | Dashboard visualisations |
| Notifications | react-hot-toast | 2 | In-app toasts |
| Icons | react-icons | 4 | Interface iconography |
| Backend | Node.js | 18+ (verified on 24) | Server runtime, ESM modules |
| Framework | Express | 4 | REST API and middleware pipeline |
| Database | MongoDB | Atlas or local | Document store |
| ODM | Mongoose | 8 | Schemas, indexes, population |
| Authentication | jsonwebtoken + bcryptjs | 9 / 2 | JWT issuance, password hashing |
| Validation | Joi | 17 | Request schema validation |
| Security | helmet, express-rate-limit, express-mongo-sanitize, xss-clean | — | Headers, throttling, input hardening |
| Real-time | Socket.IO | 4 | Authenticated WebSocket rooms |
| AI | OpenRouter chat completions | `deepseek/deepseek-chat` | Lesson assistant, flashcards, quiz generation |
| Media | Cloudinary | 1 | Image and authenticated video storage |
| Uploads | Multer | 1 | Multipart file handling |
| Cache | Redis | 4 | Cache layer present but not started |
| Tests | Jest + Supertest + mongodb-memory-server | 29 / 6 / 11 | API integration tests on an in-memory database |
| Linting | ESLint + React plugins | 8 | Client static analysis |

**Verification note:** versions are the ranges declared in `client/package.json` and `server/package.json`. OpenRouter, Cloudinary, and Redis appear in server configuration and services; Redis is intentionally not connected at boot.

---

## 4. System Architecture

### High-level architecture

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React SPA<br/>Vite + Tailwind"]
        API_CLIENT["Axios client<br/>Bearer token + refresh interceptor"]
        WS_CLIENT["Socket.IO client<br/>JWT handshake"]
    end

    subgraph Server["Node.js / Express"]
        MW["Middleware<br/>helmet, CORS, parsers, sanitization, rate limits"]
        ROUTES["Routers"]
        GUARDS["protect + authorize<br/>+ ownership checks"]
        CTRL["Controllers"]
        MODELS["Mongoose models"]
        SOCKET["Socket.IO gateway<br/>course rooms"]
        SERVICES["Services<br/>AI, storage, video, Redis"]
    end

    DB[("MongoDB")]
    OR["OpenRouter API"]
    CL["Cloudinary"]

    UI --> API_CLIENT
    API_CLIENT -->|"HTTPS /api/*"| MW
    MW --> ROUTES --> GUARDS --> CTRL --> MODELS --> DB
    CTRL --> SERVICES
    SERVICES -->|"chat completions"| OR
    SERVICES -->|"signed uploads and URLs"| CL
    WS_CLIENT <-->|"WebSocket"| SOCKET
    SOCKET --> DB
    CTRL -->|"broadcast after write"| SOCKET
```

### Component responsibilities

| Component | Responsibility |
| --- | --- |
| React SPA | Rendering, route protection by role, optimistic UI feedback, token storage |
| Axios client | Single base URL, attaches access token, retries once after refreshing an expired token |
| Express app | Middleware ordering, route mounting, JSON 404, centralized error handler |
| Routers | Path definitions and the middleware chain for each endpoint |
| `protect` | Verifies the JWT, loads the user, rejects inactive accounts |
| `authorize` | Restricts a route to one or more roles |
| Ownership middleware | Resolves the course/lesson/quiz/announcement and proves the caller owns it |
| Controllers | Request validation, business rules, persistence, response shaping |
| Mongoose models | Schema, indexes, password hashing, token generation, progress helpers |
| Services | OpenRouter calls, Cloudinary upload/signing, optional Redis cache |
| Socket.IO gateway | Authenticated connections, room membership, event fan-out |
| MongoDB | Durable storage for users, courses, lessons, quizzes, progress, discussions |

### Request and data flow

1. The SPA calls the API through a single Axios instance whose base URL is `VITE_API_URL` + `/api`.
2. Every request passes global security headers, the global rate limiter, CORS, body parsing, and sanitization.
3. The matched router applies `protect`, then `authorize`, then any resource-ownership middleware.
4. The controller validates input, reads or writes through Mongoose, and returns `{ success, data | message }`.
5. On write paths that other users should observe (discussion, announcement), the controller emits a Socket.IO event to the course room after the database write succeeds.
6. The client applies the response, and any open course room receives the broadcast.

### Architectural boundaries

- The client never decides authorization; it hides UI affordances, and the server rejects unauthorized operations.
- Media never flows through Express. The API returns a short-lived signed Cloudinary URL, and the browser fetches the asset directly from Cloudinary.
- External services are isolated in `server/src/services/`, so AI and storage providers can be replaced without touching controllers.

---

## 5. Project Directory Structure

```text
skillify/
├── client/                              # React + Vite SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/                   # AdminStats, UserManagement, InstructorApprovals, CourseModeration
│   │   │   ├── common/                  # LessonPlayer
│   │   │   ├── instructor/              # FlashcardGenerator
│   │   │   ├── layout/                  # Navbar, Footer, InstructorLayout
│   │   │   ├── student/                 # LessonAssistant
│   │   │   └── ui/                      # Button, Card, Input
│   │   ├── context/AuthContext.jsx      # Session state, login/register/logout, user refresh
│   │   ├── pages/
│   │   │   ├── admin/                   # AdminDashboard
│   │   │   ├── auth/                    # Login, Signup
│   │   │   ├── instructor/              # InstructorDashboard, DashboardAnalytics, CreateCourse,
│   │   │   │                            # ManageCourse, QuizEditor, QuizList
│   │   │   ├── public/                  # LandingPage, CourseList, CourseDetail, AboutPage, ContactPage
│   │   │   └── student/                 # StudentDashboard, MyCourses, LessonPage, QuizPlayer
│   │   ├── routes/                      # ProtectedRoute, RoleRoute
│   │   ├── services/                    # api.js, auth.service.js, socket.js
│   │   ├── App.jsx                      # Route table and layouts
│   │   ├── main.jsx                     # React entry point
│   │   └── index.css                    # Tailwind layers and design tokens
│   ├── .env.example
│   ├── vite.config.js                   # Dev port 5173, /api proxy to localhost:5000
│   └── vercel.json                      # SPA rewrite to index.html
│
├── server/                              # Express API + Socket.IO
│   ├── src/
│   │   ├── config/config.js             # Environment loading and defaults
│   │   ├── controllers/                 # auth, course, lesson, quiz, progress, analytics, admin,
│   │   │                                # announcement, discussion, aiAssistant, flashcard, video
│   │   ├── middleware/                  # auth, ownership, rbac, security, validation, aiRateLimit
│   │   ├── models/                      # User, Course, Lesson, Enrollment, Quiz, Progress,
│   │   │                                # Flashcard, Discussion, Announcement
│   │   ├── routes/                      # One router per resource
│   │   ├── services/                    # aiAssistant, storage, video, redis
│   │   ├── utils/jwt.util.js            # Access/refresh/verification token helpers
│   │   ├── app.js                       # Express app, middleware, route mounting, error handler
│   │   └── socket.js                    # Socket.IO authentication, rooms, events
│   ├── tests/
│   │   ├── api.test.js                  # Auth, RBAC, course lifecycle, enrollment, lessons, quizzes
│   │   ├── ownership.test.js            # Cross-instructor isolation, admin bypass, payload sanitization
│   │   ├── helpers/testServer.js        # Binds the Express app to an ephemeral port
│   │   └── setup-env.js                 # Jest environment defaults
│   ├── server.js                        # HTTP server, Mongo connection, Socket.IO bootstrap
│   └── .env.example
│
├── DEPLOYMENT.md                        # Render + Vercel deployment guide
├── SECURITY.md
└── README.md
```

### Directory responsibilities

| Directory | Responsibility |
| --- | --- |
| `client/src/pages` | One component per route; pages own data fetching for their screen |
| `client/src/components` | Reusable UI grouped by audience; no routing decisions |
| `client/src/context` | Global auth session; the only React context in the app |
| `client/src/services` | All network and socket access; pages never call `fetch` directly |
| `client/src/routes` | Authentication and role gates for protected routes |
| `server/src/routes` | Endpoint surface and middleware composition |
| `server/src/controllers` | Business logic and response shaping |
| `server/src/middleware` | Cross-cutting concerns: identity, roles, ownership, limits, validation |
| `server/src/models` | Data contracts, indexes, and document-level behaviour |
| `server/src/services` | Third-party integrations kept out of controllers |
| `server/tests` | HTTP-level integration tests against the real Express app |

---

## 6. Database Architecture and Data Modeling

### Entity-relationship diagram

```mermaid
erDiagram
    USER ||--o{ COURSE : "instructs"
    USER ||--o{ ENROLLMENT : "enrolls"
    COURSE ||--o{ ENROLLMENT : "receives"
    COURSE ||--o{ LESSON : "contains"
    COURSE ||--o{ QUIZ : "contains"
    LESSON |o--o{ QUIZ : "optional link"
    LESSON ||--o{ FLASHCARD : "has"
    USER ||--o{ FLASHCARD : "creates"
    USER ||--o{ PROGRESS : "owns"
    COURSE ||--o{ PROGRESS : "tracked in"
    USER ||--o{ DISCUSSION : "writes"
    COURSE ||--o{ DISCUSSION : "hosts"
    DISCUSSION |o--o{ DISCUSSION : "threaded reply"
    COURSE ||--o{ ANNOUNCEMENT : "has"
    USER ||--o{ ANNOUNCEMENT : "posts"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        ObjectId enrolledCourses
        boolean instructorApproved
        boolean isActive
        number learningStreak
    }

    COURSE {
        ObjectId _id PK
        string title
        string description
        string category
        string level
        string status
        ObjectId instructor FK
        ObjectId lessons
        ObjectId quizzes
        number enrollmentCount
        number totalDuration
        boolean isFree
    }

    LESSON {
        ObjectId _id PK
        string title
        ObjectId course FK
        string videoUrl
        string videoPublicId
        number duration
        number order
        boolean isFree
        boolean isPublished
    }

    QUIZ {
        ObjectId _id PK
        string title
        ObjectId course FK
        ObjectId lesson FK
        number passingScore
        number timeLimit
        number attemptsAllowed
        boolean isAIGenerated
    }

    ENROLLMENT {
        ObjectId _id PK
        ObjectId student FK
        ObjectId course FK
        string status
        number progress
        date enrolledAt
    }

    PROGRESS {
        ObjectId _id PK
        ObjectId user FK
        ObjectId course FK
        ObjectId completedLessons
        number completionPercentage
        boolean isCompleted
    }

    FLASHCARD {
        ObjectId _id PK
        ObjectId lessonId FK
        ObjectId createdBy FK
        string question
        string answer
    }

    DISCUSSION {
        ObjectId _id PK
        ObjectId course FK
        ObjectId author FK
        ObjectId parentMessage FK
        string content
        ObjectId likes
        boolean isPinned
        boolean isResolved
    }

    ANNOUNCEMENT {
        ObjectId _id PK
        ObjectId course FK
        ObjectId instructor FK
        string title
        string content
        string priority
        ObjectId readBy
    }
```

### Model responsibilities

| Model | Purpose | Notable rules |
| --- | --- | --- |
| `User` | Identity, role, profile, enrollment mirror, refresh tokens | `email` unique and lowercased; `password` `select: false` and bcrypt-hashed in a `pre('save')` hook at cost 12; `toJSON` strips password, refresh tokens, and verification token |
| `Course` | Catalogue entry and owner link | `instructor` required; category and level enums; `status` draft/published/archived; unique sparse `slug`; text index over title, descriptions, and tags |
| `Lesson` | Video lesson inside a course | `course` and `order` required; `duration` in seconds; index `{ course, order }` |
| `Quiz` | Assessment with embedded questions | `course` required; `lesson` optional; `passingScore` 0-100; `totalPoints` virtual |
| `Enrollment` | Authoritative student-course membership | Unique compound index `{ student, course }`; `status` active/completed/dropped |
| `Progress` | Per-student course progress | Unique compound index `{ user, course }`; completed lessons and quiz scores |
| `Flashcard` | Instructor-authored revision cards | Indexed by `lessonId`; compound index `{ lessonId, createdAt }` |
| `Discussion` | Threaded course messages | `parentMessage` self-reference; likes array; pinned and resolved flags |
| `Announcement` | Instructor notices for a course | Priority enum; `readBy` tracks readers |

### Relationships and ownership

- **Ownership chain.** `Course.instructor → User._id` is the single source of truth for course ownership. Lessons and quizzes inherit ownership through `course`.
- **Student membership.** `Enrollment` is authoritative; `User.enrolledCourses` is a denormalized mirror used by lesson access checks, discussions, and "My Courses". The enrollment endpoint updates both.
- **Progress identity.** `Progress` is keyed by the pair `{ user, course }`, so a student has at most one progress document per course regardless of how many lessons they open.
- **Denormalized counters.** `Course.enrollmentCount` increments on enrollment; `Course.totalDuration` is recalculated after a lesson video upload.
- **Legacy pricing fields.** `Course.isFree` and `Course.price` remain in the schema for existing documents. Course creation forces `isFree: true` and `price: 0`, updates cannot change them, and no price is displayed anywhere.

### Important data flows

1. **Enroll:** `Enrollment.create` → `User.enrolledCourses.addToSet` → `Course.enrollmentCount` increment.
2. **Watch:** `Enrollment.findOne` (or course ownership or admin role) → Cloudinary signed URL → browser playback.
3. **Complete:** `Progress` upsert → completed lesson appended once → percentage recomputed from lessons plus passed quizzes.
4. **Quiz submit:** raw answers compared with `correctAnswer` → score and percentage → best score and attempt count written to `Progress.quizScores` → completion recomputed.
5. **Discuss:** sanitized message persisted → populated author → `discussion:new` emitted to `course:<id>`.

---

## 7. System Design

### Client-server separation

The React application is a static bundle that consumes a stateless JSON API. Session state is carried by a Bearer token, so the frontend can be hosted independently of the API. This keeps deployment flexible and prevents server-rendering concerns from leaking into the UI code.

### RESTful API design

Resources are nouns with predictable verbs: `/api/courses`, `/api/lessons`, `/api/quizzes`, `/api/progress`, `/api/discussions`, `/api/announcements`. Responses share an envelope — `{ success: true, data }` or `{ success: false, message }` — which lets the client handle errors uniformly.

### MVC-style backend organization

The server follows a route → controller → model structure:

- **Routes** declare the URL and compose middleware.
- **Controllers** hold business rules and shape responses.
- **Models** own schema, indexes, and document behaviour.
- **Services** wrap external providers.
- **Middleware** centralizes identity, roles, ownership, validation, and abuse protection.

This separation keeps HTTP concerns out of persistence code and makes ownership rules reusable across resources.

### Separation of concerns

| Concern | Location | Why |
| --- | --- | --- |
| Authentication | `auth.middleware.js`, `jwt.util.js` | One implementation for every protected route |
| Authorization | `authorize`, `ownership.middleware.js` | Role and ownership are distinct checks and can be composed |
| Validation | Joi schemas and controller guards | Schema validation where shapes are fixed; targeted checks where payloads are dynamic |
| Persistence | Mongoose models | Indexes and invariants live with the data |
| Integrations | `services/` | Provider failures are mapped to API errors in one place |
| Presentation | `client/src/pages` and `components` | Screens can change without touching transport logic |

### Database interaction

Each request opens no manual connection; `server.js` connects once at boot and Mongoose pools connections. Queries use projections (`select`) to exclude secrets, `populate` for referenced documents, and aggregation pipelines for analytics. Compound unique indexes enforce enrollment and progress invariants under concurrency.

### Authentication architecture

- Passwords are hashed with bcrypt (cost 12).
- Access tokens are short-lived (default 15 minutes) and signed with `JWT_ACCESS_SECRET`.
- Refresh tokens are longer-lived (default 7 days), signed with a different secret, and contain a UUID `jti` so two tokens issued in the same second are never identical.
- Each refresh token is stored in `User.refreshTokens`; rotation replaces the exact stored token atomically with `findOneAndUpdate` on the token value.
- Logout removes the presented refresh token and clears both cookies.
- The client attaches the access token from `localStorage`; on a `401` it attempts one refresh and replays the original request.

### Role-based access control

`protect` establishes identity; `authorize('instructor', 'admin')` restricts the route. Roles are `student`, `instructor`, and `admin`. Public self-registration is limited to `student` and `instructor`, and the Joi schema strips unknown fields, so a request cannot grant itself `admin`.

### Instructor ownership validation

Role checks alone are insufficient: any instructor holds the role, but only one owns a given course. `ownership.middleware.js` resolves the resource, follows its parent relationship, and compares the owner id with the authenticated user:

| Helper | Resolves | Rule |
| --- | --- | --- |
| `requireCourseOwner` | Course from param or body | Owner or admin |
| `requireLessonOwner` | Lesson, then its course | Owner of the parent course or admin |
| `requireQuizOwner` | Quiz, then its course | Owner of the parent course or admin |
| `requireAnnouncementOwner` | Announcement | Author or admin |

Failure semantics are consistent: invalid or missing resource → `404`; existing resource owned by someone else → `403`. Loaded documents are attached to the request (`req.course`, `req.lesson`, `req.quiz`) so controllers cannot accidentally re-query and skip the check.

### Centralized API communication

`client/src/services/api.js` is the only HTTP entry point. It sets the base URL, attaches the token, and owns refresh-and-retry behaviour. Pages call semantic endpoints, so a change to authentication headers or error handling happens in one file.

### Real-time communication

Socket.IO shares the HTTP server. Connections are authenticated during the handshake, and room membership is checked against the database before a socket may join `course:<id>`. Controllers broadcast only after a successful write, keeping the database authoritative.

### External service integration

- **OpenRouter** is called from one service with a fixed model, a 30-second timeout, and two retries with exponential backoff.
- **Cloudinary** receives uploads as `authenticated` video or transformed images, and signs playback URLs with a one-hour expiry.
- **Redis** is implemented behind a connection flag; the app runs without it because `connectRedis()` is not called at startup.

### Why these decisions

- Server-side authorization survives client tampering and direct API calls.
- Signed media URLs avoid proxying large files through the API and prevent link sharing from granting access indefinitely.
- A unique enrollment index turns a race condition into a deterministic `400`.
- Server-side grading keeps answer keys out of the browser.
- Isolating providers makes failures explicit ("Cloudinary is not configured", "AI service configuration error") instead of generic 500s.

---

## 8. Application Workflows

### 8.1 User authentication workflow

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant C as React Client
    participant A as Express API
    participant D as MongoDB

    U->>C: Submit registration form
    C->>A: POST /api/auth/register
    A->>A: Joi validates name, email, password, role
    A->>D: Check email uniqueness
    alt email available
        A->>D: Create user (bcrypt hash in pre-save hook)
        A-->>C: 201 Registration successful
    else duplicate email
        A-->>C: 400 User already exists
    end

    U->>C: Submit login form
    C->>A: POST /api/auth/login
    A->>D: findOne(email) with password selected
    A->>A: bcrypt.compare
    alt credentials valid and account active
        A->>A: Sign access token (15m) and refresh token (7d, unique jti)
        A->>D: Push refresh token, set httpOnly cookies
        A-->>C: user + tokens
        C->>C: Persist user and tokens in localStorage
    else invalid or deactivated
        A-->>C: 401 or 403
    end

    C->>A: Protected request with Authorization Bearer
    A->>A: Verify signature and expiry
    A->>D: Load user, check isActive
    alt valid
        A-->>C: 200 Response
    else expired
        A-->>C: 401
        C->>A: POST /api/auth/refresh-token
        A->>D: Verify token is still stored, then rotate atomically
        A-->>C: New access and refresh tokens
        C->>A: Replay original request once
    end
```

**Protected frontend routes.** `RoleRoute` waits for session loading, redirects unauthenticated users to `/login`, and redirects a signed-in user whose role is not allowed back to `/`. The lesson route is open to all three roles because instructors and admins may preview their own content; the API still enforces enrollment.

### 8.2 Course creation and publication workflow

```mermaid
flowchart TD
    A["Instructor signs in"] --> B["POST /api/courses"]
    B --> C["protect verifies JWT"]
    C --> D{"Role is instructor or admin?"}
    D -- No --> E["403 Forbidden"]
    D -- Yes --> F["Controller allowlists fields"]
    F --> G["Set instructor = authenticated user<br/>force isFree = true, price = 0"]
    G --> H["Course.create in MongoDB<br/>status defaults to draft"]
    H --> I["201 Created"]
    I --> J["Instructor uploads thumbnail<br/>POST /api/courses/:id/thumbnail"]
    J --> K["requireCourseOwner"]
    K --> L["Cloudinary image upload<br/>800x450 transform"]
    L --> M["Course.thumbnail updated"]
    I --> N["Instructor adds lessons and quizzes"]
    N --> O["PUT /api/courses/:id with status = published"]
    O --> P["requireCourseOwner"]
    P --> Q["publishedAt set on first publication"]
    Q --> R["Course visible in catalogue"]
```

### 8.3 Student enrollment workflow

```mermaid
flowchart TD
    A["Student browses catalogue<br/>GET /api/courses"] --> B["Opens course<br/>GET /api/courses/:id"]
    B --> C{"Signed in?"}
    C -- No --> D["Redirect to /login"]
    C -- Yes --> E["Clicks Enroll Now"]
    E --> F["POST /api/courses/:id/enroll"]
    F --> G["protect verifies JWT"]
    G --> H{"Role is student?"}
    H -- No --> I["403 Only students can enroll"]
    H -- Yes --> J["Validate course id and existence"]
    J --> K["Enrollment.exists student + course"]
    K -- Already enrolled --> L["400 Already enrolled"]
    K -- Not enrolled --> M["Enrollment.create"]
    M --> N{"Unique index conflict?"}
    N -- Yes --> L
    N -- No --> O["User.enrolledCourses addToSet"]
    O --> P["Course.enrollmentCount + 1"]
    P --> Q["201 Enrolled in course"]
    Q --> R["Course appears in My Courses"]
    R --> S["Lesson access checks now pass"]
```

### 8.4 Lesson learning workflow

```mermaid
flowchart TD
    A["Student opens lesson page"] --> B["GET /api/lessons/:lessonId"]
    B --> C{"Admin, course instructor,<br/>enrolled, or free preview?"}
    C -- No --> D["403 Enrollment required"]
    C -- Yes --> E["Lesson metadata returned"]
    E --> F["GET /api/lessons/:lessonId/access"]
    F --> G["Check active Enrollment document"]
    G --> H{"Access granted?"}
    H -- No --> I["403 or 404 when no video exists"]
    H -- Yes --> J["Cloudinary signed URL, 1 hour expiry"]
    J --> K["Browser plays video directly from Cloudinary"]
    K --> L["Video ends"]
    L --> M["POST /api/progress/:courseId/lessons/:lessonId/complete"]
    M --> N["Lesson must belong to the course"]
    N --> O["Append to completedLessons if absent"]
    O --> P["Recompute percentage over lessons + passed quizzes"]
    P --> Q{"100%?"}
    Q -- Yes --> R["Mark Progress complete with timestamp"]
    Q -- No --> S["Save partial progress"]
```

### 8.5 Quiz workflow

```mermaid
flowchart TD
    subgraph Authoring["Instructor authoring"]
        A1["Manual entry in QuizEditor"] --> A2["POST /api/quizzes"]
        A3["AI topic prompt"] --> A4["POST /api/quizzes/generate-ai"]
        A4 --> A5["OpenRouter returns JSON"]
        A5 --> A6["Validate 4 options and answer index"]
        A6 --> A2
        A2 --> A7["requireCourseOwner"]
        A7 --> A8["Quiz saved and linked to course"]
    end

    subgraph Attempt["Student attempt"]
        B1["GET /api/quizzes/:id"] --> B2{"Student enrolled?"}
        B2 -- No --> B3["403"]
        B2 -- Yes --> B4["correctAnswer and explanation stripped"]
        B4 --> B5["Student selects options"]
        B5 --> B6["POST /api/quizzes/:id/submit"]
        B6 --> B7["Server compares each answer index"]
        B7 --> B8["Score, total points, percentage, passed"]
        B8 --> B9["Progress.quizScores: best score, attempts"]
        B9 --> B10["Completion percentage recomputed"]
        B10 --> B11["Result returned with review when allowed"]
    end
```

### 8.6 AI-assisted learning workflow

```mermaid
flowchart TD
    A["Student asks a question in the lesson AI tab"] --> B["POST /api/ai-assistant/ask"]
    B --> C["protect verifies JWT"]
    C --> D["AI rate limiter: 10 per hour per user"]
    D --> E{"Input valid?<br/>lessonId present, question 1-500 chars"}
    E -- No --> F["400 Validation message"]
    E -- Yes --> G["Load lesson"]
    G --> H{"Student enrolled in the lesson's course?"}
    H -- No --> I["403 Enrollment required"]
    H -- Yes --> J["Build context from title, description, notes"]
    J --> K["Truncate context to 3000 characters"]
    K --> L["POST to OpenRouter<br/>deepseek/deepseek-chat, 30s timeout, 2 retries"]
    L --> M{"Upstream result"}
    M -- Success --> N["Sanitize text and return answer"]
    M -- 401 --> O["500 AI configuration error"]
    M -- 429 --> P["429 AI rate limit reached"]
    M -- Timeout --> Q["503 AI timed out"]
    M -- Unparseable --> R["500 Unexpected AI format"]
```

### 8.7 Administrative workflow

```mermaid
flowchart LR
    A["Admin signs in"] --> B["protect + authorize admin"]
    B --> C["Platform overview<br/>GET /api/admin/analytics/overview"]
    B --> D["User management<br/>GET /api/admin/users"]
    D --> E["Change role<br/>PUT /api/admin/users/:id/role"]
    D --> F["Block or unblock<br/>PUT /api/admin/users/:id/status"]
    B --> G["Instructor approvals<br/>GET /api/admin/instructors/pending"]
    G --> H["Approve<br/>POST /api/admin/instructors/:id/approve"]
    G --> I["Reject<br/>POST /api/admin/instructors/:id/reject"]
    B --> J["Course moderation<br/>GET /api/admin/courses"]
    J --> K["Publish or unpublish<br/>PUT /api/admin/courses/:id/unpublish"]
    J --> L["Force delete<br/>DELETE /api/admin/courses/:id"]
    E --> M["Self-role change blocked"]
    F --> N["Self-block blocked"]
```

---

## 9. Backend Request Lifecycle and API Pipeline

### Pipeline

```mermaid
flowchart TD
    A["Client request<br/>HTTPS + Bearer token"] --> B["Express server"]
    B --> C["helmet security headers"]
    C --> D["Global rate limiter<br/>100 requests / 15 min / IP"]
    D --> E["CORS allowlist<br/>CLIENT_URL plus dev origins"]
    E --> F["express.json + urlencoded<br/>cookie-parser"]
    F --> G["express-mongo-sanitize<br/>then xss-clean"]
    G --> H{"Route matched?"}
    H -- No --> I["404 JSON Route not found"]
    H -- Yes --> J["Route middleware chain"]
    J --> K["protect: verify JWT,<br/>load user, reject if inactive"]
    K --> L["authorize: role allowlist"]
    L --> M["Ownership middleware:<br/>resolve resource, compare owner"]
    M --> N["Joi validation where mounted<br/>auth register, login, verify-email"]
    N --> O["Controller<br/>inline validation and business rules"]
    O --> P["Mongoose model / aggregation"]
    P --> Q[("MongoDB")]
    Q --> R["Response envelope<br/>success + data or message"]
    R --> S{"Error thrown?"}
    S -- Yes --> T["Central error handler<br/>status, message, stack only in development"]
    S -- No --> U["Client receives JSON"]
    T --> U
```

### Middleware responsibilities

| Stage | Implementation | Behaviour |
| --- | --- | --- |
| Security headers | `helmet` with a CSP and `crossOriginEmbedderPolicy: false` | Restricts script/style/image sources and disables the embedder policy that would block cross-origin media |
| Global throttling | `express-rate-limit` configured by `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS` | 15 minutes / 100 requests by default |
| CORS | Origin function | In production only `CLIENT_URL`; in development also `localhost` and `127.0.0.1` on ports 5173 and 5174. Unknown origins receive no CORS headers rather than a 500 |
| Body parsing | `express.json`, `express.urlencoded` | 10 MB limits |
| Cookies | `cookie-parser` | Enables cookie-based refresh and access token fallback |
| NoSQL injection | `express-mongo-sanitize` | Strips `$` and dotted keys from input |
| XSS | `xss-clean` | Escapes HTML-sensitive input |
| Authentication | `protect` | Bearer token first, then `accessToken` cookie; verifies signature, loads user, rejects inactive accounts |
| Authorization | `authorize(...roles)` | 401 without a user, 403 when the role is not allowed |
| Ownership | `requireCourseOwner`, `requireLessonOwner`, `requireQuizOwner` | 404 for missing resources, 403 for foreign resources, admin bypass |
| Validation | `validate(schema)` | Joi with `abortEarly: false` and `stripUnknown: true`, returning field-level errors |

### Authentication details

`protect` reads the token from `Authorization: Bearer <token>` and falls back to the `accessToken` cookie. It verifies the signature with the access secret, then reloads the user from MongoDB so a deleted, deactivated, or role-changed account is handled immediately rather than at token expiry.

### Role and ownership checks

Role checks answer "may this kind of user call this route?"; ownership checks answer "may this specific user touch this record?". Both are required for instructor content routes. Analytics for a single course repeats the ownership comparison in the controller because its route is not wrapped by the ownership middleware.

### Input validation

- Joi schemas cover registration, login, email verification, and are exported for course, lesson, quiz, and ObjectId shapes.
- Controllers validate route identifiers with `mongoose.Types.ObjectId.isValid` and return `404` for malformed ids.
- Dynamic payloads (updates, quiz submissions, AI requests) are validated inline: allowlisted fields, array shape checks, and bounded values such as a maximum AI question length of 500 characters.
- Query strings for the public catalogue are built from an explicit field allowlist rather than by passing the raw query into MongoDB.

### Database operations

Controllers use `find`, `findOne`, `findById`, `create`, `findOneAndUpdate`, `countDocuments`, `aggregate`, and `populate`. Multi-document outcomes that matter (enrollment mirror and counter) are written as follow-up updates; there is no transaction wrapper.

### Error handling and responses

Controllers catch errors and return explicit status codes. The final error middleware logs and returns `err.status || 500` with a JSON envelope, including a stack trace only when `NODE_ENV=development`. Unknown routes return a JSON `404`, never an HTML error page.

---

## 10. API Documentation Overview

- **Base URL:** `http://localhost:5000` in development; `https://<api-host>` in production.
- **API prefix:** every endpoint below is under `/api` except the health check.
- **Envelope:** `{ "success": true, "data": ... }` or `{ "success": false, "message": "..." }`.
- **Authentication:** `Authorization: Bearer <accessToken>`. Refresh and access tokens are also set as `httpOnly` cookies at login.
- **Access labels:** Public, Authenticated, Student, Instructor/Admin, Owner or Admin.

### Health

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Liveness probe; returns success, message, and timestamp |

### Auth — `/api/auth`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/register` | Public, 5 per 15 min | Create a student or instructor account |
| POST | `/login` | Public, 5 per 15 min | Authenticate and issue tokens |
| POST | `/verify-email` | Public | Consume an email-verification token |
| POST | `/refresh-token` | Public with refresh token | Rotate access and refresh tokens |
| POST | `/logout` | Authenticated | Revoke the presented refresh token and clear cookies |
| GET | `/me` | Authenticated | Return the current user |

### Courses — `/api/courses`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | Paginated catalogue; query: `search`, `category`, `level`, `language`, `status`, `isFree`, `instructor`, `price[gte|lte|gt|lt]`, `sort`, `select`, `page`, `limit` |
| GET | `/my-courses` | Instructor/Admin | Owned courses; admins see all |
| GET | `/enrolled` | Authenticated | Enrolled courses with progress percentage |
| GET | `/:id` | Public | Course with instructor, lesson summaries, and sanitized quizzes |
| POST | `/:id/enroll` | Student | Free enrollment |
| POST | `/` | Instructor/Admin | Create a course owned by the caller |
| PUT | `/:id` | Owner or Admin | Update allowlisted course fields |
| DELETE | `/:id` | Owner or Admin | Delete the course document |
| POST | `/:id/thumbnail` | Owner or Admin | Multipart `thumbnail`, images up to 5 MB |

### Lessons — `/api/lessons`

All lesson routes require authentication (`router.use(protect)`).

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/:lessonId` | Enrolled, course owner, admin, or free preview | Lesson metadata and notes |
| POST | `/` | Owner of `courseId` or Admin | Create a lesson in a course the caller owns |
| PUT | `/:id` | Owner of the parent course or Admin | Update allowlisted lesson fields |
| DELETE | `/:id` | Owner of the parent course or Admin | Delete lesson, unlink from course, remove media |
| POST | `/:lessonId/video` | Owner of the parent course or Admin | Multipart `video` upload to Cloudinary |
| GET | `/:lessonId/access` | Enrolled, course owner, admin, or free preview | Signed playback URL valid for one hour |

### Quizzes — `/api/quizzes`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/generate-ai` | Instructor/Admin | Generate 1-15 questions from a topic |
| POST | `/` | Owner of `courseId` or Admin | Create a quiz and link it to the course |
| GET | `/:id` | Authenticated; students must be enrolled | Quiz; answers stripped for students |
| PUT | `/:id` | Owner of the parent course or Admin | Update allowlisted quiz fields |
| DELETE | `/:id` | Owner of the parent course or Admin | Delete quiz and unlink it from the course |
| POST | `/:id/submit` | Authenticated | Grade an array of selected option indices |

### Progress — `/api/progress`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/:courseId` | Authenticated | Progress document, or an empty structure when none exists |
| POST | `/:courseId/lessons/:lessonId/complete` | Authenticated | Mark a lesson complete; the lesson must belong to the course |

### Analytics — `/api/analytics`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/instructor` | Instructor/Admin | Student, course, published counts and top courses |
| GET | `/student/overview` | Authenticated | Enrolled/completed counts, estimated minutes, streak, recent activity |
| GET | `/student/progress` | Authenticated | Per-course progress detail |
| GET | `/student/achievements` | Authenticated | Milestone badges derived from progress |
| GET | `/admin/overview` | Admin | User, course, and enrollment totals with growth windows |
| GET | `/admin/users` | Admin | Registration trends, role split, active students, top instructors |
| GET | `/admin/courses` | Admin | Category mix, popular courses, completion rates, recent courses |
| GET | `/course/:courseId/overview` | Course owner or Admin | Enrollment and completion statistics |
| GET | `/course/:courseId/engagement` | Course owner or Admin | Per-student engagement and at-risk counts |
| GET | `/course/:courseId/performance` | Course owner or Admin | Quiz averages, pass rates, lesson completion |

### AI — `/api/ai-assistant` and `/api/ai/flashcards`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/ai-assistant/ask` | Authenticated; enrolled students | Answer a question about a lesson, 10 requests/hour |
| POST | `/ai/flashcards/generate` | Instructor/Admin | Generate five flashcards from lesson content, 10 requests/hour |
| POST | `/ai/flashcards/save` | Instructor/Admin | Replace the caller's saved flashcards for a lesson |
| GET | `/ai/flashcards/lesson/:lessonId` | Authenticated | Saved flashcards for a lesson |

### Discussions — `/api/discussions`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/` | Enrolled, course owner, or Admin; 10 per minute | Post a message or reply |
| GET | `/course/:courseId` | Enrolled, course owner, or Admin | Paginated top-level messages |
| GET | `/:id/replies` | Authenticated | Replies to a message |
| PUT | `/:id` | Author | Edit message content |
| DELETE | `/:id` | Author, course owner, or Admin | Delete a message and its replies |
| POST | `/:id/like` | Authenticated | Toggle a like |
| POST | `/:id/pin` | Course owner or Admin | Toggle pinned state |
| POST | `/:id/resolve` | Course owner or Admin | Toggle resolved state |

### Announcements — `/api/announcements`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/` | Course owner or Admin | Create and broadcast an announcement |
| GET | `/course/:courseId` | Enrolled, course owner, or Admin | List announcements |
| PUT | `/:id` | Author or Admin | Update and broadcast changes |
| DELETE | `/:id` | Author or Admin | Delete and broadcast removal |
| POST | `/:id/read` | Authenticated | Record the caller as a reader |

### Admin — `/api/admin`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/users` | Admin | Paginated users with role, status, and search filters |
| PUT | `/users/:id/role` | Admin | Change a role; changing your own role is rejected |
| PUT | `/users/:id/status` | Admin | Block or unblock; blocking yourself is rejected |
| GET | `/instructors/pending` | Admin | Instructors awaiting approval |
| POST | `/instructors/:id/approve` | Admin | Approve an instructor |
| POST | `/instructors/:id/reject` | Admin | Reject and revert the account to student |
| GET | `/courses` | Admin | Paginated courses with status, category, and search filters |
| PUT | `/courses/:id/unpublish` | Admin | Set status to `published` or `draft` |
| DELETE | `/courses/:id` | Admin | Force delete a course |
| GET | `/analytics/overview` | Admin | Alias of `/api/analytics/admin/overview` |
| GET | `/analytics/usage` | Admin | Alias of `/api/analytics/admin/users` |
| GET | `/analytics/courses` | Admin | Alias of `/api/analytics/admin/courses` |

### Users — `/api/users`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| PUT | `/profile` | Authenticated | Update name and bio |
| PUT | `/change-password` | Authenticated | Change password after verifying the current one |

### Video — mounted on `/api`

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/videos/upload` | Instructor/Admin | Multipart `video`, 100 MB limit |
| PUT | `/lessons/:id/video` | Instructor/Admin | Attach a video by upload or existing public id |
| GET | `/videos/stream/:lessonId` | Authenticated; enrolled, course owner, or Admin | Return a playback URL |

**Not present in this codebase:** payment, order, checkout, subscription, webhook, invoice, refund, SMTP, email delivery, and password-recovery endpoints. Requests to those paths return the JSON `404` handler.

---

## 11. Authentication and Security Architecture

### Implemented mechanisms

| Control | Implementation |
| --- | --- |
| Password hashing | bcrypt with cost 12 in a Mongoose `pre('save')` hook; `password` is `select: false` and removed by `toJSON` |
| Access tokens | JWT signed with `JWT_ACCESS_SECRET`, default 15-minute expiry, payload `{ userId, email, role }` |
| Refresh tokens | JWT signed with a different secret, default 7-day expiry, unique `jti` per token |
| Token rotation | `findOneAndUpdate` replaces the exact stored token atomically; a reused token is rejected with `401` |
| Token storage | Refresh tokens persisted in `User.refreshTokens`; removed on logout |
| Cookie transport | `httpOnly`, `sameSite: strict`, `secure` in production, 15-minute access cookie and 7-day refresh cookie |
| Frontend route protection | `RoleRoute` checks authentication and allowed roles before rendering |
| Backend authentication | `protect` on all private routers; disallowed role yields `403`, missing or invalid token `401` |
| Role-based access | `authorize(...roles)` on privileged routes |
| Resource ownership | Course, lesson, quiz, and announcement ownership middleware with admin bypass |
| Input validation | Joi with unknown-field stripping on auth; allowlists and inline checks elsewhere |
| CORS | Explicit origin allowlist; production accepts only `CLIENT_URL` |
| Security headers | Helmet with content security policy; cross-origin embedder policy disabled for media |
| Rate limiting | Global 100/15 min; auth 5/15 min skipping successful logins; discussions 10/min; AI 10/hour per user with admins exempt |
| Injection hardening | `express-mongo-sanitize` and `xss-clean` on all input |
| Mass-assignment protection | Explicit update allowlists for courses, lessons, and quizzes; ownership fields excluded |
| Response hygiene | Public course payloads omit lesson video fields and quiz answer keys; user JSON omits secrets |
| Enrollment authorization | Student identity from the JWT; duplicates blocked by a unique index; lesson and media access require an active enrollment |
| Secret management | Server and client read untracked `.env` files; both packages git-ignore `.env` variants |
| Registration privilege | Self-registration cannot request `admin`; the schema and controller both reject it |

### Recommended future improvements

These are not implemented and should not be assumed present:

- Move access tokens out of `localStorage` into memory with an `httpOnly` refresh cookie only, reducing XSS impact.
- Mount the existing `csrfProtection` helper (currently defined but unused) if cookie-authenticated mutations become the primary flow.
- Add audit logging for administrative actions and authentication failures.
- Enforce quiz `timeLimit` and `attemptsAllowed` on the server.
- Re-check course membership when listing discussion replies and when writing progress, not only on lesson access.
- Add a dependency and secret scanning step to CI.
- Rotate and revoke all sessions after a password change.
- Add account lockout or progressive delays beyond the current IP-based login limiter.

---

## 12. Real-Time Communication Architecture

Socket.IO is attached to the same HTTP server as Express (`server/server.js`), so no second port or gateway is required.

### Connection and room lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor U as Student or Instructor
    participant C as Browser + socket.io-client
    participant S as Socket.IO server
    participant D as MongoDB

    U->>C: Sign in
    C->>C: Read accessToken from localStorage
    C->>S: connect with auth.token
    S->>S: Verify JWT with access secret
    S->>D: Load user by decoded userId
    alt token and user valid
        S-->>C: connected
    else missing or invalid
        S-->>C: connect_error Authentication error
    end

    C->>S: join:course courseId
    S->>D: Load course
    S->>S: Check owner, enrolledCourses, or admin
    alt authorized
        S->>S: Join room course:courseId
        S-->>C: joined:course courseId
    else not authorized
        S-->>C: error Not authorized to join this course room
    end

    U->>S: discussion post is sent over REST
    Note over C,D: The REST controller writes first, then broadcasts
    S-->>C: discussion:new to room course:courseId
    C->>S: leave:course courseId
```

### Server events

| Direction | Event | Payload | Behaviour |
| --- | --- | --- | --- |
| Client to server | `join:course` | `courseId` | Verifies course existence and membership, joins `course:<id>`, acknowledges with `joined:course`, otherwise emits `error` |
| Client to server | `leave:course` | `courseId` | Leaves the room |
| Client to server | `typing:start` | `{ courseId }` | Relays `discussion:typing` to other room members |
| Client to server | `typing:stop` | `{ courseId }` | Relays `discussion:typing:stop` |
| Server to client | `joined:course` | `{ courseId }` | Room join acknowledged |
| Server to client | `discussion:new` | Populated message | Broadcast by `createMessage` after persistence |
| Server to client | `discussion:updated` | Populated message | Broadcast on edit, pin, and resolve |
| Server to client | `discussion:deleted` | Message id | Broadcast after deletion |
| Server to client | `discussion:liked` | `{ messageId, userId, action, likesCount }` | Broadcast on like toggle |
| Server to client | `announcement:new` | Populated announcement | Broadcast on creation; the student dashboard shows a toast |
| Server to client | `announcement:updated` | Populated announcement | Broadcast on update |
| Server to client | `announcement:deleted` | Announcement id | Broadcast on deletion |
| Server to client | `error` | `{ message }` | Authorization or lookup failure |

### Implementation notes

- The client service (`client/src/services/socket.js`) connects with the stored access token and exposes `joinCourse`, `leaveCourse`, `on`, `off`, and `emit`.
- The student dashboard joins the rooms of all enrolled courses and listens for `announcement:new`.
- Discussion messages are created over REST, not over the socket, so validation, authorization, and sanitization stay in one place. The socket is a notification channel.
- Rooms are per course; there are no namespaces. Typing events are supported by the server but the current UI does not render typing indicators.

---

## 13. AI Integration Architecture

### Provider and model

| Item | Value |
| --- | --- |
| Provider | OpenRouter chat completions |
| Endpoint | `https://openrouter.ai/api/v1/chat/completions` |
| Model | `deepseek/deepseek-chat` |
| Timeout | 30 seconds per attempt |
| Retries | 2 retries with exponential backoff |
| Temperature | 0.7 |
| Max tokens | 1024 |
| Credential | `OPENROUTER_API_KEY` (server only) |

### Request flow

```mermaid
flowchart LR
    A["React feature<br/>lesson assistant, flashcards, quiz builder"] --> B["Express route"]
    B --> C["protect + role checks"]
    C --> D{"Feature"}
    D -- "Lesson assistant" --> E["aiAssistant.controller<br/>enrollment check, 500-char question"]
    D -- "Flashcards" --> F["flashcard.controller<br/>lesson ownership context"]
    D -- "Quiz questions" --> G["quiz.controller<br/>topic and count 1-15"]
    E --> H["aiAssistant.service"]
    F --> H
    G --> H
    H --> I["Build system and user messages<br/>truncate context to 3000 chars"]
    I --> J["axios POST to OpenRouter"]
    J --> K{"HTTP result"}
    K -- "200" --> L["Extract choices[0].message.content"]
    K -- "401" --> M["AI_AUTH_ERROR"]
    K -- "429" --> N["AI_RATE_LIMITED"]
    K -- "Timeout" --> O["AI_TIMEOUT"]
    L --> P["Strip HTML and script tags"]
    P --> Q["Structured data or answer"]
    Q --> R["JSON response to client"]
    M --> S["500 configuration error"]
    N --> T["429 try again shortly"]
    O --> U["503 timed out"]
```

### Feature-specific behaviour

| Feature | Endpoint | Input | Output |
| --- | --- | --- | --- |
| Lesson assistant | `POST /api/ai-assistant/ask` | `lessonId`, `question` (max 500 characters) | `{ answer }` grounded in lesson title, description, and content |
| Flashcard generation | `POST /api/ai/flashcards/generate` | `lessonId` | Five `{ question, answer }` cards, not persisted until saved |
| Quiz generation | `POST /api/quizzes/generate-ai` | `topic`, `count` (clamped 1-15) | Questions with four options, a correct index, an explanation, and 1 point |

### Guardrails implemented

- **Authorization:** students must have an active enrollment for the lesson's course; flashcard and quiz generation require instructor or admin.
- **Rate limiting:** lesson assistant and flashcard generation share a 10-requests-per-hour limiter keyed by user id, with admins skipped.
- **Input bounds:** question length, topic presence, and question count are validated before any provider call.
- **Context bounds:** lesson context is truncated to 3000 characters to control prompt size and cost.
- **Output handling:** generated text is stripped of HTML and script tags; flashcards and quiz arrays are structurally validated before use.
- **Failure mapping:** provider authentication, rate limits, timeouts, and parse failures become distinct HTTP statuses instead of a generic 500.
- **Key isolation:** `OPENROUTER_API_KEY` is read only in the server service; no AI key is exposed to Vite.

### Verified status

The integration code, request construction, parsing, and error mapping were inspected. A live provider call was **not** executed, because it would consume the project owner's OpenRouter credits. Without a key, the endpoints return the configuration error path by design.

---

## 14. Installation and Local Development

### Prerequisites

| Requirement | Notes |
| --- | --- |
| Node.js 18 or newer | Verified locally on Node 24.18.0; both packages use ESM |
| npm 9 or newer | A lockfile is not committed, so installs resolve ranges (see [Known Limitations](#22-known-limitations)) |
| MongoDB | Local `mongod` or a MongoDB Atlas cluster with this machine's IP in Network Access |
| Git | To clone the repository |
| OpenRouter account | Optional; required only for AI endpoints |
| Cloudinary account | Optional; required only for thumbnail and video upload |

### Clone the repository

```bash
git clone https://github.com/7wyk/SKILLIFY-E-learning-platform-MERN-Stack.git
cd SKILLIFY-E-learning-platform-MERN-Stack
```

### Install backend dependencies

```bash
cd server
npm install
```

### Install frontend dependencies

```bash
cd ../client
npm install
```

### Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Then edit both files using the tables in [Environment Variables](#15-environment-variables). The server requires a valid `MONGODB_URI` and two distinct JWT secrets before it can serve authenticated traffic.

Format note for the backend: `dotenv` loads `.env` from the process working directory, so start the API **from `server/`**. Starting it from the repository root leaves the JWT secrets undefined and token verification fails.

### Run the application

Two terminals:

```bash
# Terminal 1 — API
cd server
npm run dev
# http://localhost:5000
```

```bash
# Terminal 2 — frontend
cd client
npm run dev
# http://localhost:5173
```

Health check:

```bash
curl http://localhost:5000/health
```

Expected response:

```json
{ "success": true, "message": "Server is running", "timestamp": "..." }
```

The Vite dev server proxies `/api` to `http://localhost:5000`, but the client uses the absolute `VITE_API_URL` by default, so the proxy is only a fallback.

### Create the first administrator

Public registration cannot create admins. Promote an existing account directly in MongoDB:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

No migration step is required: Mongoose creates collections and indexes on first use, and the API exits with a diagnostic message if MongoDB is unreachable.

### Available scripts

**Server**

| Command | Description |
| --- | --- |
| `npm start` | Start the API with `node server.js` |
| `npm run dev` | Start with nodemon |
| `npm test` | Jest with coverage, using an in-memory MongoDB |
| `npm run test:watch` | Jest in watch mode |

**Client**

| Command | Description |
| --- | --- |
| `npm run dev` | Vite dev server on port 5173 |
| `npm run build` | Production bundle in `client/dist` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint over `src` for `.js` and `.jsx` |

---

## 15. Environment Variables

Never commit real values. Both packages ignore `.env`, `.env.local`, and `.env.production`.

### Backend — `server/.env`

| Variable | Required | Description | Example placeholder |
| --- | --- | --- | --- |
| `NODE_ENV` | Yes | Runtime mode; controls error detail and CORS strictness | `development` |
| `PORT` | Yes | API port; falls back to `5000` when unset or empty | `5000` |
| `CLIENT_URL` | Yes | Frontend origin; the only accepted CORS origin in production | `http://localhost:5173` |
| `MONGODB_URI` | Yes | MongoDB connection string | `mongodb://localhost:27017/skillify` |
| `JWT_ACCESS_SECRET` | Yes | Access-token signing secret; use a long random value | `replace-with-a-long-random-string` |
| `JWT_REFRESH_SECRET` | Yes | Refresh-token signing secret; must differ from the access secret | `replace-with-a-different-long-random-string` |
| `JWT_ACCESS_EXPIRE` | No | Access-token lifetime; default `15m` | `15m` |
| `JWT_REFRESH_EXPIRE` | No | Refresh-token lifetime; default `7d` | `7d` |
| `OPENROUTER_API_KEY` | For AI | Enables the lesson assistant, flashcards, and quiz generation | `sk-or-v1-your-openrouter-api-key` |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key | `your_api_key` |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret | `your_api_secret` |
| `REDIS_URL` | No | Redis connection string; caching is implemented but not started | `redis://localhost:6379` |
| `RATE_LIMIT_WINDOW_MS` | No | Global rate-limit window; default 900000 ms | `900000` |
| `RATE_LIMIT_MAX_REQUESTS` | No | Global request cap per window; default 100 | `100` |

Generate strong secrets with:

```bash
openssl rand -hex 32
```

### Frontend — `client/.env`

| Variable | Required | Description | Example placeholder |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | API origin **without** `/api` and without a trailing slash; the Axios client appends `/api` | `http://localhost:5000` |
| `VITE_SOCKET_URL` | No | Socket.IO origin; falls back to `VITE_API_URL` | `http://localhost:5000` |

> Do not append `/api` to `VITE_API_URL`. The client builds `${VITE_API_URL}/api`, so a suffix produces `/api/api/...` and 404s.

> Never place `MONGODB_URI`, JWT secrets, `OPENROUTER_API_KEY`, or Cloudinary secrets in a `VITE_*` variable. Vite inlines them into the public bundle. The client needs no provider keys because courses are free.

---

## 16. Testing and Code Quality

### Framework

- **Jest 29** as the runner, invoked with `--experimental-vm-modules` because the server uses ESM.
- **Supertest 6** for HTTP assertions against the real Express app.
- **mongodb-memory-server 11** for an isolated in-memory database, so tests never touch Atlas or local data.
- `server/tests/helpers/testServer.js` binds the app to an ephemeral port; `setup-env.js` supplies test environment defaults.

### Test commands

```bash
cd server
npm test          # Jest with coverage
npm run test:watch
```

```bash
cd client
npm run lint
npm run build
```

### Suites

| Suite | Coverage |
| --- | --- |
| `tests/api.test.js` | Health and JSON 404; registration and bcrypt storage; duplicate registration; invalid credentials; token issuance; `/auth/me`; missing and tampered tokens; refresh rotation including reuse rejection and cookie fallback; weak-password validation; student blocked from admin routes; admin access; students blocked from course creation; course creation defaults (`draft`, `isFree`, `price: 0`); public listing and pagination; keyword search; course update; 404 for unknown ids; direct enrollment with side effects; duplicate enrollment; unauthenticated enrollment; enrolled-course listing; lesson creation and enrollment-gated access; non-enrolled lesson rejection; idempotent lesson completion; cross-course lesson rejection; progress read; quiz creation, answer hiding, grading, and malformed submissions; removed payment, subscription, webhook, and password-recovery routes returning 404 |
| `tests/ownership.test.js` | Instructor A cannot update, delete, or hijack instructor B's course; per-instructor `/my-courses`; admin sees all; owner cannot reassign `instructor` or change `price`/`enrollmentCount`; admin moderation; students rejected; unknown ids return 404; cross-instructor analytics rejected; cross-instructor announcement rejected; public payload hides video URLs, quiz answers, and explanations; lesson and quiz ownership for create, update, delete, and video upload; admin bypass; students blocked; self-registration as admin rejected |

### Measured results

| Check | Command | Result |
| --- | --- | --- |
| API tests | `npm test -- --coverage=false` in `server/` | **2 suites passed, 58 tests passed**, about 25 seconds |
| Client lint | `npm run lint` in `client/` | **0 errors, 7 warnings** (pre-existing `react-hooks/exhaustive-deps` warnings) |
| Client build | `npm run build` in `client/` | **Success**, 164 modules transformed, 439.84 kB JS and 47.08 kB CSS |

There is no frontend unit or component test setup. Frontend verification is the production build, lint, and manual browser checks.

---

## 17. Deployment Architecture

A complete step-by-step guide for the topology below is in [`DEPLOYMENT.md`](./DEPLOYMENT.md). The repository contains deployment configuration, but no live deployment was performed or verified as part of this documentation.

### Topology

| Layer | Platform | Configuration |
| --- | --- | --- |
| Frontend | Vercel | Root `client`, framework Vite, build `npm run build`, output `dist`; `vercel.json` rewrites all paths to `index.html` for SPA deep links |
| Backend | Render | Root `server`, build `npm install`, start `npm start`, health check `/health`; binds to the injected `PORT` |
| Database | MongoDB Atlas | Connection string in `MONGODB_URI`; the host running the API must be allowlisted in Network Access |
| Media | Cloudinary | Server-side cloud name, API key, and API secret; assets uploaded as authenticated video and transformed images |
| AI | OpenRouter | Server-side API key only |

### Environment configuration

1. Set `NODE_ENV=production`, a production `MONGODB_URI`, and two distinct strong JWT secrets on the API host.
2. Set `CLIENT_URL` to the exact frontend origin, including scheme and without a trailing slash. In production it is the only accepted CORS origin.
3. Set `VITE_API_URL` and `VITE_SOCKET_URL` on the frontend build to the API origin, with no `/api` suffix. Vite inlines these at build time, so changing them requires a redeploy.
4. Add `OPENROUTER_API_KEY` and the three `CLOUDINARY_*` values as server secrets. Without them, AI and upload endpoints return descriptive configuration errors.

### CORS and cookies

- HTTP CORS accepts `CLIENT_URL` in production; development additionally accepts `localhost` and `127.0.0.1` on ports 5173 and 5174.
- Socket.IO CORS lists `CLIENT_URL` plus the two Vite dev origins in `server/src/socket.js`.
- Authentication cookies are `secure` when `NODE_ENV=production`, so the API must be served over HTTPS for cookie-based refresh to work. The primary flow uses the Bearer token and is unaffected by cross-site cookie policy.

### Socket.IO in production

Socket.IO uses the same HTTP server, so a single Render web service is sufficient. No extra port, proxy, or gateway is needed. Two operational notes:

- Horizontal scaling requires a shared adapter (for example the Redis adapter) and sticky sessions, because rooms are held in process memory. Neither is configured.
- The client derives its socket origin from `VITE_SOCKET_URL`, falling back to `VITE_API_URL`.

### Post-deploy checklist

```bash
curl -i https://<api-host>/health          # 200 with success: true
curl -i https://<api-host>/api/auth/me     # 401, not 500
```

Then open the deployed frontend, sign in, load `/courses`, enroll in a course, and confirm that no request targets `localhost:5000`.

---

## 18. Development Pipeline

```mermaid
flowchart LR
    A["Developer"] --> B["Git working tree"]
    B --> C["Feature branch"]
    C --> D["Code changes"]
    D --> E["Run API tests<br/>npm test"]
    E --> F["Lint and build client<br/>npm run lint / build"]
    F --> G["Commit"]
    G --> H["Pull request"]
    H --> I["Code review"]
    I --> J["Merge to main"]
    J --> K["Manual deploy<br/>Render + Vercel"]

    E -.-> L["Suggested: CI on push<br/>tests, lint, build"]
    F -.-> L
    I -.-> M["Suggested: required checks<br/>and review approval"]
    K -.-> N["Suggested: automated deploy<br/>after merge"]
```

### Implemented in this repository

- Git-based workflow with feature branches and pull requests.
- Jest API suites that run entirely offline against an in-memory database.
- ESLint configuration for the client and a production Vite build.
- Manual deployment steps documented for Render and Vercel.

### Suggested, not automated

- No CI configuration is committed (`.github/workflows` does not exist), so tests and lint do not run automatically.
- No automated deployment, preview environments, coverage thresholds, or dependency scanning.
- No commit-message enforcement or changelog generation.

A minimal next step would be one workflow that runs `npm test` in `server/`, then `npm run lint` and `npm run build` in `client/`, on every pull request.

---

## 19. Roadmap and Future Improvements

### Completed and verified

- Free, immediate course enrollment with duplicate protection.
- JWT authentication with access and refresh tokens, rotation, revocation, and cookie fallback.
- Role-based access control for student, instructor, and admin.
- Instructor resource ownership across courses, lessons, quizzes, and announcements.
- Course, lesson, and quiz authoring with Cloudinary media upload and signed playback.
- Server-side quiz grading with hidden answer keys.
- Per-student, per-course progress and dashboard analytics.
- AI lesson assistant, flashcard generation, and quiz generation with rate limits and sanitization.
- Authenticated Socket.IO course rooms with discussion and announcement broadcasts.
- Admin user management, instructor approvals, and course moderation.
- 58 API integration tests and a documented deployment path.

### In progress or partially surfaced

- Announcement authoring exists in the API and broadcasts in real time, but the instructor UI does not yet provide a dedicated announcement composer.
- Typing indicators are relayed by the server but not rendered by the client.
- Analytics endpoints for admin user and course trends exist; the admin UI currently surfaces the overview, user management, approvals, and moderation tabs.
- Redis caching is implemented but disabled at startup.

### Planned improvements

- Add CI for tests, lint, and build, and commit lockfiles for reproducible installs.
- Enforce quiz time limits and attempt caps on the server, and add a visible timer.
- Add frontend component or end-to-end tests for enrollment, lesson playback, and quiz submission.
- Move access tokens out of `localStorage` and mount the unused CSRF helper.
- Enable Redis caching for catalogue and analytics reads.
- Add structured logging, request ids, and error monitoring.
- Improve accessibility: keyboard navigation for the lesson player, focus management in modals, and contrast review.
- Add an administrator-initiated password reset flow that does not depend on email delivery.
- Add certificate generation if the existing enrollment certificate fields are to be used.
- Publish course drafts separately from the public catalogue (`GET /api/courses` currently returns every status).

---

## 20. Contribution Guidelines

1. **Fork and clone**

   ```bash
   git clone https://github.com/<your-username>/SKILLIFY-E-learning-platform-MERN-Stack.git
   cd SKILLIFY-E-learning-platform-MERN-Stack
   ```

2. **Create a feature branch**

   ```bash
   git checkout -b feature/short-description
   ```

   Use `fix/`, `docs/`, `test/`, or `refactor/` prefixes for other kinds of work.

3. **Install and run**

   Follow [Installation and Local Development](#14-installation-and-local-development). Create both `.env` files from their templates.

4. **Make focused changes**

   - Keep authorization decisions on the server.
   - Add new fields to update allowlists explicitly; never pass a request body straight into an update.
   - Do not expose video URLs, quiz answers, or user secrets in API responses.
   - Do not add payment, subscription, or email-delivery dependencies: those integrations were intentionally removed.

5. **Verify before committing**

   ```bash
   cd server && npm test
   cd ../client && npm run lint && npm run build
   ```

   If you change an API contract, update `server/tests/api.test.js` or `server/tests/ownership.test.js` in the same change.

6. **Commit with a clear message**

   The repository does not enforce a convention; [Conventional Commits](https://www.conventionalcommits.org/) is recommended:

   ```text
   feat(courses): add lesson ordering endpoint
   fix(auth): reject refresh tokens after password change
   docs(readme): document socket events
   ```

7. **Open a pull request**

   Describe the problem, the approach, and the checks you ran. Link related issues. Keep pull requests scoped to one concern, and state explicitly anything you could not test (for example, provider calls that require credentials).

---

## 21. License and Acknowledgements

### License

**No `LICENSE` file exists in this repository.** `server/package.json` declares `MIT` in its `license` field and `client/package.json` declares none, but package metadata is not a repository license grant. Until a `LICENSE` file is added, the project should be treated as **unlicensed**, and default copyright applies.

If MIT is intended, add a `LICENSE` file at the repository root containing the standard MIT text and the copyright holder's name.

### Acknowledgements

- The React, Vite, Express, Mongoose, Socket.IO, Tailwind CSS, Cloudinary, OpenRouter, and MongoDB teams for the libraries and documentation this project builds on.
- The maintainers of Jest, Supertest, and mongodb-memory-server, whose tools make the offline API test suite possible.
- The open-source education community whose course-platform patterns informed the domain model.

No partnership, endorsement, sponsorship, or affiliation with any named company or institution is implied.

---

## 22. Known Limitations

These limitations are confirmed against the code. They are documented so contributors and reviewers do not assume behaviour that is not implemented.

| Area | Limitation |
| --- | --- |
| Payments and subscriptions | No payment, checkout, order, invoice, or subscription functionality. Courses are free and enrollment is immediate. |
| Email | No SMTP or transactional email provider. Email verification is auto-completed at registration, and there is no password-reset-by-email flow. A forgotten password must be reset by an administrator in the database. |
| AI verification | AI endpoints require `OPENROUTER_API_KEY`. The integration was reviewed but not exercised against the live provider to avoid spending owner credits. |
| Media credentials | Cloudinary values are placeholders until real credentials are supplied; uploads then fail with a descriptive "Cloudinary is not configured" error. |
| Quiz settings | `timeLimit`, `attemptsAllowed`, and `shuffleQuestions` are stored and editable, but the server does not enforce a timer or attempt cap, and the player sends answers in question order. |
| Certificates | `Enrollment.certificateIssued` and `certificateUrl` exist, but no certificate is generated. Student "certificates earned" analytics counts completed courses. |
| Course visibility | `GET /api/courses` returns courses in every status, including drafts, so drafts appear in the public catalogue. |
| Catalogue search UI | The course list filters loaded results by title and category in the browser. The API's full-text search, sorting, filtering, and pagination are available but not all are wired to UI controls. |
| Announcements UI | Announcement APIs and real-time broadcasts exist, and the student dashboard shows a toast, but there is no instructor composer screen. |
| Typing indicators | The socket server relays typing events, but no UI subscribes to them. |
| Redis | Cache helpers are implemented, yet `connectRedis()` is not called in `server.js`, so the app never caches. |
| Discussion replies | `GET /api/discussions/:id/replies` requires authentication but does not re-verify that the caller belongs to the course. |
| Progress authorization | Progress write and read endpoints require authentication and validate that the lesson belongs to the course, but do not require an active enrollment. |
| Refresh-token storage | Refresh tokens are stored as raw JWT strings in the user document rather than hashed. |
| CSRF | A `csrfProtection` middleware exists but is not mounted; the primary client flow uses a Bearer token, not session cookies. |
| Lockfiles | `package-lock.json` and `yarn.lock` are git-ignored in both packages, so `npm ci` will fail and installs are not fully reproducible. |
| CI/CD | No CI workflows or automated deployment are configured. |
| Frontend tests | No unit, component, or end-to-end test suite for the client. |
| Licensing | No `LICENSE` file at the repository root. |
| Environment reachability | The API exits at startup if MongoDB is unreachable. With Atlas, the current machine's IP must be allowlisted, otherwise the server stops with a diagnostic message. |

---

<p align="center">
  <strong>Skillify</strong> — free courses, enforced access, measurable progress.
</p>
