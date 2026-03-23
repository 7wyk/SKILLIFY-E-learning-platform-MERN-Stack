# Skillify - E-Learning Platform

> **Enterprise-grade, production-ready E-Learning platform with role-based access control, AI-powered features, and comprehensive course management.**

![Skillify](https://img.shields.io/badge/Status-Production%20Ready-success)
![Stack](https://img.shields.io/badge/Stack-MERN-blue)
![License](https://img.shields.io/badge/License-MIT-blue)

## Overview

Skillify is a full-stack online learning platform built with the MERN stack, featuring:

- **Role-Based Access Control**: Separate dashboards for Admin, Instructor, and Student
AI-Powered Features: OpenRouter LLM APIs for flashcard generation and learning assistance
- **Real-Time Features**: Socket.IO for live announcements and course discussions
- **Video Streaming**: Secure cloud-based video delivery with Cloudinary
- **Payments & Subscriptions**: Stripe and Razorpay integration for course purchases and plans
- **Analytics Dashboard**: Granular progress, enrollment, and revenue reporting
- **Modern UI**: React 18 + Tailwind CSS with a lime green (#CDFF00) theme

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Environment Setup](#-environment-setup)
- [Running Locally](#-running-locally)
- [API Documentation](#-api-documentation)
- [UI Design](#-ui-design)
- [Security Features](#-security-features)
- [Deployment](#-deployment)
- [Roadmap](#️-roadmap)

---

## ✨ Features

### For Students

- Browse, filter, and enroll in courses
- Watch video lessons with progress tracking
- Take interactive quizzes with instant feedback
- Study AI-generated flashcards (per lesson)
- View personal analytics: learning streaks, achievements, and progress
- Download certificates upon course completion
- Access an AI assistant for learning help

### For Instructors

- Create and manage courses with rich content
- Upload video lessons via Cloudinary
- Build quizzes manually (QuizEditor)
- Generate AI flashcards from lesson content (powered by Gemini)
- View per-course analytics: enrollment, engagement, and quiz performance
- Send real-time announcements to enrolled students
- Manage course discussion threads

### For Admins

- Approve and manage instructor accounts
- Platform-wide analytics: users, courses, and revenue
- User management and content moderation
- Revenue reporting and subscription oversight

---

## 🛠️ Tech Stack

### Frontend

| Technology                              | Purpose                 |
| --------------------------------------- | ----------------------- |
| **React 18**                            | UI library              |
| **Vite**                                | Build tool & dev server |
| **Tailwind CSS**                        | Utility-first styling   |
| **React Router v6**                     | Client-side routing     |
| **Chart.js + react-chartjs-2**          | Analytics charts        |
| **Socket.IO Client**                    | Real-time updates       |
| **Axios**                               | HTTP client             |    |
| **react-icons**                         | Icon library            |
| **react-hot-toast**                     | Toast notifications     |
| **date-fns**                            | Date utility library    |

### Backend

| Technology             | Purpose                                 |
| ---------------------- | --------------------------------------- |
| **Node.js**            | Runtime environment                     |
| **Express**            | Web framework                           |
| **MongoDB + Mongoose** | Database & ODM                          |
| **JWT (jsonwebtoken)** | Access & refresh token auth             |
| **Socket.IO**          | Real-time communication                 |
| **Cloudinary**         | Video & image storage                   |
| **Nodemailer**         | Email service (Gmail/SMTP)              |
   |
| **Google Gemini AI**   | AI flashcard generation & assistant     |
| **Multer**             | File upload handling                    |
| **Redis**              | Caching & session management (optional) |
| **Helmet**             | Secure HTTP headers                     |
| **Joi**                | Input validation                        |
| **bcryptjs**           | Password hashing                        |

---

## 📁 Project Structure

```
skillify/
├── client/                        # Frontend React application
│   ├── src/
│   │   ├── components/            # Reusable UI components
│   │   ├── context/               # React context providers
│   │   ├── pages/
│   │   │   ├── admin/             # AdminDashboard
│   │   │   ├── auth/              # Login, Register, etc.
│   │   │   ├── instructor/        # CreateCourse, ManageCourse, QuizEditor,
│   │   │   │                      #   InstructorDashboard, DashboardAnalytics
│   │   │   ├── student/           # StudentDashboard, MyCourses,
│   │   │   │                      #   LessonPage, QuizPlayer
│   │   │   └── public/            # LandingPage, CourseList, CourseDetail,
│   │   │                          #   AboutPage, ContactPage
│   │   ├── routes/                # Route guards (ProtectedRoute, RoleRoute)
│   │   ├── services/              # Axios API service modules
│   │   └── App.jsx                # Root component & routing
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/                        # Backend Node.js application
│   ├── src/
│   │   ├── controllers/           # Request handlers (one per feature)
│   │   ├── models/                # Mongoose models (11 models)
│   │   ├── routes/                # API route definitions (16 route files)
│   │   ├── middleware/            # Auth, rate limiting, error handling
│   │   ├── services/              # Business logic & third-party integrations
│   │   ├── utils/                 # Shared utility functions
│   │   ├── config/                # DB, Cloudinary, Redis config
│   │   ├── socket.js              # Socket.IO event handlers
│   │   └── app.js                 # Express app setup
│   ├── server.js                  # Entry point
│   ├── .env.example               # Environment variable template
│   └── package.json
│
└── README.md
```

---

## 🔧 Installation

### Prerequisites

- **Node.js 18+** and npm
- **MongoDB** (local instance or MongoDB Atlas)
- **Cloudinary** account (video/image storage)
- **Stripe** account (payments)
- **Google Gemini API** key (AI features)
- **Gmail / SMTP** credentials (email)
- **Redis** (optional, recommended for production)

### Clone & Install

```bash
git clone <your-repo-url>
cd skillify
```

**Install backend dependencies:**

```bash
cd server
npm install
```

**Install frontend dependencies:**

```bash
cd ../client
npm install
```

---

## 🔐 Environment Setup

Copy the example file and fill in your values:

```bash
cd server
cp .env.example .env
```

**Key variables — `server/.env`:**

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://localhost:27017/skillify

# JWT
JWT_ACCESS_SECRET=your-strong-access-secret
JWT_REFRESH_SECRET=your-strong-refresh-secret
JWT_ACCESS_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

# Email (Gmail)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-specific-password
EMAIL_FROM=Skillify <noreply@skillify.com>

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_MONTHLY_PRICE_ID=price_...
STRIPE_YEARLY_PRICE_ID=price_...

# Google Gemini AI
GEMINI_API_KEY=your_gemini_api_key

# Redis (optional)
REDIS_URL=redis://localhost:6379
```

**Frontend — `client/.env`:**

```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🚀 Running Locally

**Start the backend:**

```bash
cd server
npm run dev
```

Server runs on `http://localhost:5000`

**Start the frontend:**

```bash
cd client
npm run dev
```

Frontend runs on `http://localhost:5173`

### Access the Application

| URL                            | Description           |
| ------------------------------ | --------------------- |
| `http://localhost:5173`        | Frontend (React app)  |
| `http://localhost:5000/api`    | REST API base         |
| `http://localhost:5000/health` | Health check endpoint |

---

## 📚 API Documentation

All protected routes require a `Bearer <token>` in the `Authorization` header.

### Authentication — `/api/auth`

| Method | Endpoint           | Description               | Access  |
| ------ | ------------------ | ------------------------- | ------- |
| POST   | `/register`        | Register new user         | Public  |
| POST   | `/login`           | Login & receive tokens    | Public  |
| POST   | `/verify-email`    | Verify email address      | Public  |
| POST   | `/forgot-password` | Request password reset    | Public  |
| POST   | `/reset-password`  | Reset password with token | Public  |
| POST   | `/refresh-token`   | Refresh access token      | Public  |
| GET    | `/me`              | Get current user profile  | Private |

### Courses — `/api/courses`

| Method | Endpoint      | Description                | Access     |
| ------ | ------------- | -------------------------- | ---------- |
| GET    | `/`           | List all published courses | Public     |
| POST   | `/`           | Create a new course        | Instructor |
| GET    | `/:id`        | Get course details         | Public     |
| PUT    | `/:id`        | Update course              | Instructor |
| DELETE | `/:id`        | Delete course              | Instructor |
| POST   | `/:id/enroll` | Enroll in a course         | Student    |

### Lessons — `/api/lessons`

| Method | Endpoint | Description        | Access     |
| ------ | -------- | ------------------ | ---------- |
| POST   | `/`      | Create lesson      | Instructor |
| GET    | `/:id`   | Get lesson content | Private    |
| PUT    | `/:id`   | Update lesson      | Instructor |
| DELETE | `/:id`   | Delete lesson      | Instructor |

### Videos — `/api/videos`

| Method | Endpoint  | Description                | Access     |
| ------ | --------- | -------------------------- | ---------- |
| POST   | `/upload` | Upload video to Cloudinary | Instructor |
| DELETE | `/:id`    | Delete video               | Instructor |

### Quizzes — `/api/quizzes`

| Method | Endpoint      | Description         | Access     |
| ------ | ------------- | ------------------- | ---------- |
| POST   | `/`           | Create quiz         | Instructor |
| GET    | `/:id`        | Get quiz            | Private    |
| PUT    | `/:id`        | Update quiz         | Instructor |
| POST   | `/:id/submit` | Submit quiz answers | Student    |

### AI Features — `/api/ai`

| Method | Endpoint                       | Description                              | Access     |
| ------ | ------------------------------ | ---------------------------------------- | ---------- |
| POST   | `/flashcards/generate`         | Generate flashcards from lesson (Gemini) | Instructor |
| POST   | `/flashcards/save`             | Save generated flashcards                | Instructor |
| GET    | `/flashcards/lesson/:lessonId` | Get flashcards for a lesson              | Private    |
| POST   | `/assistant`                   | AI chat assistant                        | Private    |

### Analytics — `/api/analytics`

| Method | Endpoint                        | Description                   | Access     |
| ------ | ------------------------------- | ----------------------------- | ---------- |
| GET    | `/admin/overview`               | Platform overview stats       | Admin      |
| GET    | `/admin/revenue`                | Revenue trends                | Admin      |
| GET    | `/admin/users`                  | User growth analytics         | Admin      |
| GET    | `/admin/courses`                | Course performance            | Admin      |
| GET    | `/instructor`                   | Instructor's course analytics | Instructor |
| GET    | `/student/overview`             | Student learning overview     | Student    |
| GET    | `/student/progress`             | Detailed course progress      | Student    |
| GET    | `/student/achievements`         | Achievements & milestones     | Student    |
| GET    | `/course/:courseId/overview`    | Course overview               | Private    |
| GET    | `/course/:courseId/engagement`  | Student engagement data       | Instructor |
| GET    | `/course/:courseId/performance` | Quiz & completion performance | Instructor |

### Payments & Subscriptions — `/api/payments`, `/api/subscriptions`, `/api/webhook`

| Method | Endpoint                   | Description                  | Access          |
| ------ | -------------------------- | ---------------------------- | --------------- |
| POST   | `/payments/create-intent`  | Create Stripe payment intent | Private         |
| POST   | `/subscriptions/subscribe` | Create subscription plan     | Private         |
| POST   | `/subscriptions/cancel`    | Cancel subscription          | Private         |
| POST   | `/webhook`                 | Stripe webhook handler       | Public (Stripe) |

### Discussions & Announcements — `/api/discussions`, `/api/announcements`

| Method | Endpoint                   | Description            | Access     |
| ------ | -------------------------- | ---------------------- | ---------- |
| GET    | `/discussions/:courseId`   | Get course discussions | Private    |
| POST   | `/discussions`             | Post a discussion      | Private    |
| POST   | `/announcements`           | Send announcement      | Instructor |
| GET    | `/announcements/:courseId` | Get announcements      | Private    |

### Users & Progress — `/api/users`, `/api/progress`

| Method | Endpoint              | Description          | Access  |
| ------ | --------------------- | -------------------- | ------- |
| GET    | `/users`              | List all users       | Admin   |
| PUT    | `/users/:id`          | Update user profile  | Private |
| GET    | `/progress/:courseId` | Get lesson progress  | Private |
| POST   | `/progress/complete`  | Mark lesson complete | Student |

---

## 🎨 UI Design

| Attribute         | Value                                                       |
| ----------------- | ----------------------------------------------------------- |
| **Primary Color** | Lime Green — `#CDFF00`                                      |
| **Typography**    | Inter (body), Outfit (headings)                             |
| **Style**         | Modern SaaS — dark-friendly, clean cards, subtle animations |
| **Responsive**    | Mobile-first design                                         |

---

## 🔒 Security Features

- JWT access tokens (15 min) + refresh tokens (7 days)
- Password hashing with **bcrypt**
- Email verification on registration
- Role-based route protection (Admin / Instructor / Student)
- **Rate limiting** on API endpoints (configurable via env)
- Dedicated **AI rate limiter** (10 req/hour per user for Gemini endpoints)
- XSS and MongoDB injection prevention
- Secure HTTP headers via **Helmet**
- Input validation with **Joi**
- Stripe webhook signature verification

---

## 📦 Deployment

### Frontend (Vercel)

```bash
cd client
npm run build
vercel --prod
```

### Backend (Render / Railway)

1. Push the `server/` folder to GitHub
2. Connect your repository to Render or Railway
3. Set all environment variables from `.env.example`
4. Set the start command to: `node server.js`

### Environment Variables for Production

| Variable                | Notes                                             |
| ----------------------- | ------------------------------------------------- |
| `NODE_ENV`              | Set to `production`                               |
| `MONGODB_URI`           | Use MongoDB Atlas connection string               |
| `CLIENT_URL`            | Set to your deployed frontend URL                 |
| `REDIS_URL`             | Use managed Redis (Upstash, Redis Cloud)          |
| `STRIPE_WEBHOOK_SECRET` | Use the live webhook secret from Stripe dashboard |

---

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Live streaming classes
- [ ] Multi-language support
- [ ] Gamification features (XP, badges)
- [ ] Community forums
- [ ] Advanced AI tutoring (conversation history)

---

**Built with React, Node.js, and AI** 🚀
