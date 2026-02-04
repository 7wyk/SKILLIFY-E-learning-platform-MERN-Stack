# Skillify - E-Learning Platform

> **Enterprise-grade, production-ready E-Learning platform with AI-powered features, role-based access control, and monetization capabilities.**

![Skillify](https://img.shields.io/badge/Status-Production%20Ready-success)
![License](https://img.shields.io/badge/License-MIT-blue)

## 🚀 Overview

Skillify is a comprehensive online learning platform built with the MERN stack, featuring:

- **Role-Based Access Control**: Admin, Instructor, and Student dashboards
- **AI-Powered Learning**: Quiz generation using Gemini AI
- **Payment Integration**: Stripe for course purchases and subscriptions
- **Real-Time Features**: Socket.IO for announcements and discussions
- **Video Streaming**: Secure cloud-based video delivery with Cloudinary
- **Analytics Dashboard**: Track progress, enrollments, and revenue
- **Modern UI**: Clean, professional design with lime green (#CDFF00) theme

## 📋 Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Environment Setup](#environment-setup)
- [Running Locally](#running-locally)
- [Deployment](#deployment)
- [API Documentation](#api-documentation)
- [Contributing](#contributing)

## ✨ Features

### For Students
- Browse and enroll in courses
- Watch video lessons with progress tracking
- Take AI-generated quizzes
- View analytics and learning streaks
- Purchase courses or subscribe for unlimited access
- Download certificates upon completion

### For Instructors
- Create and manage courses
- Upload video lessons
- Create quizzes manually or with AI assistance
- View student analytics and revenue
- Send real-time announcements
- Manage course discussions

### For Admins
- Manage users and instructors
- Approve instructor accounts
- Platform-wide analytics
- Content moderation
- User management

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Chart.js** - Analytics visualization
- **Socket.IO Client** - Real-time updates
- **Axios** - HTTP client
- **Stripe.js** - Payment processing

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Socket.IO** - Real-time communication
- **Redis** - Caching and sessions
- **Stripe** - Payment gateway
- **Cloudinary** - Video/image storage
- **Gemini AI** - Quiz generation
- **Nodemailer** - Email service

## 📁 Project Structure

```
skillify/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React context providers
│   │   ├── services/      # API services
│   │   ├── routes/        # Route guards
│   │   ├── utils/         # Utility functions
│   │   └── assets/        # Static assets
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
│
├── server/                # Backend Node.js application
│   ├── src/
│   │   ├── controllers/   # Request handlers
│   │   ├── models/        # MongoDB models
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Custom middleware
│   │   ├── services/      # Business logic
│   │   ├── utils/         # Utility functions
│   │   ├── sockets/       # Socket.IO handlers
│   │   ├── config/        # Configuration
│   │   └── app.js         # Express app
│   ├── server.js          # Entry point
│   └── package.json
│
├── README.md
├── DEPLOYMENT.md
└── ENV_SETUP.md
```

## 🔧 Installation

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local or Atlas)
- Redis (optional, for production)
- Stripe account
- Cloudinary account
- Gemini AI API key
- Email service (Gmail/SendGrid)

### Clone Repository
```bash
git clone <your-repo-url>
cd skillify
```

### Install Dependencies

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd client
npm install
```

## 🔐 Environment Setup

See [ENV_SETUP.md](./ENV_SETUP.md) for detailed environment variable configuration.

### Quick Setup

**Backend (.env):**
```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/skillify
JWT_ACCESS_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
STRIPE_SECRET_KEY=sk_test_...
GEMINI_API_KEY=your-gemini-key
CLOUDINARY_CLOUD_NAME=your-cloud-name
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
```

**Frontend (.env):**
```env
VITE_API_URL=http://localhost:5000/api
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

## 🚀 Running Locally

### Start Backend
```bash
cd server
npm run dev
```
Server runs on `http://localhost:5000`

### Start Frontend
```bash
cd client
npm run dev
```
Frontend runs on `http://localhost:5173`

### Access the Application
- **Frontend**: http://localhost:5173
- **API**: http://localhost:5000/api
- **Health Check**: http://localhost:5000/health

## 📦 Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deploy

**Frontend (Vercel):**
```bash
cd client
npm run build
vercel --prod
```

**Backend (Render/Railway):**
```bash
cd server
# Push to GitHub and connect to Render/Railway
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify-email` - Verify email
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/refresh-token` - Refresh access token
- `GET /api/auth/me` - Get current user

### Course Endpoints (Coming Soon)
- `GET /api/courses` - Get all courses
- `POST /api/courses` - Create course (Instructor)
- `GET /api/courses/:id` - Get course details
- `PUT /api/courses/:id` - Update course (Instructor)
- `DELETE /api/courses/:id` - Delete course (Instructor)

## 🎨 UI Design

The platform follows a modern SaaS design with:
- **Primary Color**: Lime Green (#CDFF00)
- **Typography**: Inter (body), Outfit (headings)
- **Style**: Clean, professional, with subtle animations
- **Responsive**: Mobile-first design

## 🔒 Security Features

- JWT access and refresh tokens
- Password hashing with bcrypt
- Email verification
- Rate limiting
- XSS protection
- CSRF protection
- MongoDB injection prevention
- Secure HTTP headers (Helmet)
- Input validation (Joi)

## 🧪 Testing

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

## 📝 License

MIT License - see LICENSE file for details

## 👥 Contributors

Built with ❤️ by [Your Name]

## 🆘 Support

For issues and questions:
- GitHub Issues: [Create an issue]
- Email: support@skillify.com

## 🗺️ Roadmap

- [ ] Mobile app (React Native)
- [ ] Live streaming classes
- [ ] Advanced analytics
- [ ] Multi-language support
- [ ] Gamification features
- [ ] Community forums

---

**Made with React, Node.js, and AI** 🚀
