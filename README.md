# Student Management System (Full-Stack Web Application)

A full-stack **Student Management System** built with **React.js (Vite)**, **Node.js / Express.js**, and **PostgreSQL**. It provides a responsive administrative interface and RESTful API to register, view, search, filter, sort, paginate, edit, and delete student records with persistent PostgreSQL storage.

---

## Features

- **Dashboard (`/`)**: Live PostgreSQL-backed summary metrics (Total Students, Active Departments, Recently Registered in the last 7 days), clickable Department & Academic Year distribution bars, recent registrations table, and quick actions.
- **Student Directory (`/students`)**: Paginated directory displaying database ID, Student ID, full name, email, phone number, department, academic year, and registration date.
- **Server-Side Search, Filtering & Sorting**: Case-insensitive partial matching (`ILIKE`) across name, student ID, email, phone, and department, combined with department/year filters, sorting, and pagination.
- **Add Student (`/students/new`)**: Validated registration form with real-time field formatting, client- and server-side validation, duplicate Student ID/email conflict handling (`409 Conflict`), and loading/disabled states to prevent duplicate submissions.
- **View Student Details (`/students/:id`)**: Detailed profile view retrieved by database primary key with contact links, academic/personal info, PostgreSQL timestamps, and Edit/Delete actions.
- **Edit Student (`/students/:id/edit`)**: Loads existing student data by ID, validates updates, and persists changes in PostgreSQL (automatically updating `updated_at` via database trigger).
- **Delete Student**: Confirmation modal identifying the target student before sending `DELETE /api/students/:id` and refreshing the directory and dashboard.
- **Responsive Design & UX**: Collapsible sidebar navigation, mobile card table layout, toast feedback banners, empty states, loading spinners, and graceful API/network error recovery.

---

## Technology Stack

- **Frontend**: React 19, JavaScript (ES Modules), Vite, React Hooks, CSS3
- **Backend**: Node.js, Express.js, `cors`, `dotenv`
- **Database**: PostgreSQL (`pg` connection pool, parameterized SQL queries, trigger-managed `updated_at`)
- **Testing & Tooling**: Node.js built-in test runner (`node --test`), `oxlint`, Postman collection (`backend/postman/`)

---

## Project Structure

```text
Full-Stack-Web-Dev/
├── backend/
│   ├── config/db.js                  # PostgreSQL Pool configuration & startup check
│   ├── controllers/studentController.js # CRUD, search/filter/pagination & stats handlers
│   ├── database/schema.sql           # PostgreSQL students table & updated_at trigger
│   ├── middleware/errorHandler.js    # 404 & centralized error middleware
│   ├── postman/                      # Importable Postman API test collection
│   ├── routes/studentRoutes.js       # Express routes for /api/students
│   ├── tests/
│   │   ├── api.test.js               # Live PostgreSQL CRUD & API validation tests
│   │   └── unit.test.js              # Unit & mocked HTTP tests
│   ├── utils/
│   │   ├── queryBuilder.js           # Safe parameterized search/filter/sort/pagination SQL
│   │   └── validation.js             # Payload validation & ID parsing
│   ├── .env.example                  # Backend environment variable template
│   └── server.js                     # Express application entrypoint
├── src/
│   ├── components/                   # Reusable UI components (Sidebar, Header, Form, Table, Modal, Toast)
│   ├── pages/                        # Page views (Dashboard, Directory, Details, Form)
│   ├── services/studentApi.js        # Fetch REST API client & response normalizers
│   ├── tests/frontend.test.js        # Frontend validation, router & API client tests
│   ├── utils/                        # Date, router & validation helpers
│   ├── App.jsx                       # Application shell & route controller
│   ├── App.css                       # Administrative UI & responsive styles
│   └── index.css                     # Design system tokens & base styles
├── .env.example                      # Optional frontend environment template
├── vite.config.js                    # Vite build & /api dev/preview proxy config
└── package.json                      # Frontend scripts & dependencies
```

---

## Prerequisites

- **Node.js** v18+ (v20+ recommended)
- **PostgreSQL** 14+ (configured and running locally or hosted)
- **npm** (included with Node.js)

---

## Database Setup (PostgreSQL)

1. Create the `student_management` database:

```bash
psql -U postgres -c "CREATE DATABASE student_management;"
```

2. Initialize the schema and `updated_at` trigger:

```bash
psql -U postgres -d student_management -f backend/database/schema.sql
```

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and provide your local PostgreSQL credentials:

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_NAME=student_management
```

For cloud-hosted PostgreSQL providers (such as Render, Railway, Neon, or Supabase), `backend/config/db.js` also supports `DATABASE_URL` and `DB_SSL=true`.

### Frontend (`.env`, optional)

- During local development (`npm run dev`), Vite automatically proxies `/api/*` requests to `http://localhost:5000` (configurable via `VITE_DEV_PROXY_TARGET`).
- When deploying the frontend separately from the backend, set `VITE_API_BASE_URL` (see `.env.example`):

```env
VITE_API_BASE_URL=https://your-backend-api.example.com
```

---

## Installation & Running Locally

### 1. Install Dependencies

```bash
# Install frontend dependencies (in repository root)
npm install

# Install backend dependencies
cd backend
npm install
```

### 2. Start the Backend Server

```bash
cd backend
npm run dev
# Or for production mode:
npm start
```

Backend runs by default on `http://localhost:5000`.

### 3. Start the Frontend Server

In a second terminal from the repository root:

```bash
npm run dev
```

Frontend runs by default on `http://localhost:5173`.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API status and available endpoint paths |
| `GET` | `/api/health` | Database connectivity health check |
| `GET` | `/api/students` | List students (supports `search`, `department`, `year`, `gender`, `sortBy`, `sortOrder`, `page`, `limit`) |
| `GET` | `/api/students/stats` | Aggregate dashboard stats, breakdowns, and latest 5 registrations |
| `GET` | `/api/students/:id` | Retrieve a single student by database ID |
| `POST` | `/api/students` | Register a new student (`201 Created`) |
| `PUT` | `/api/students/:id` | Update an existing student by database ID |
| `DELETE` | `/api/students/:id` | Delete a student by database ID |

---

## Testing Instructions

### Backend Tests

```bash
cd backend

# Run unit & mocked HTTP endpoint tests (no DB password required)
npm run test:unit

# Run live PostgreSQL integration & API tests (requires valid backend/.env)
npm test

# Run both suites
npm run test:all
```

### Frontend Tests, Linting & Production Build

From the repository root:

```bash
# Run frontend unit tests
npm test

# Run linter
npm run lint

# Create production build (outputs to dist/)
npm run build
```

### Postman Collection

Import `backend/postman/Student-Management-API.postman_collection.json` into Postman to run the 11-step API verification workflow against `http://localhost:5000`.

---

## Deployment Readiness (Vercel + Neon PostgreSQL)

This project is pre-configured for **free public deployment** using two Vercel projects from this repository (Frontend at `.` and Backend at `backend/`) and **Neon PostgreSQL**:

- **Frontend (`vercel.json`)**: Vite production build (`dist/`) with SPA fallback rewrites and `VITE_API_BASE_URL` environment configuration.
- **Backend (`backend/vercel.json`, `backend/api/index.js`)**: Express serverless adapter targeting Node.js `22.x`, strict production `CORS_ORIGIN` enforcement, `16KB` JSON payload cap, security headers, and lightweight per-instance rate limiting.
- **Cloud Database (`backend/config/db.js`, `backend/database/init.js`, `backend/database/seed.sql`)**: Supports Neon pooled `DATABASE_URL`, TLS/SSL, serverless pool sizing (`max: 2` on Vercel), and repeatable fictional demo seeding (`npm run db:init` / `npm run db:seed`).

See the complete step-by-step guide in [docs/VERCEL-DEPLOYMENT.md](./docs/VERCEL-DEPLOYMENT.md).

> **Public Demo Notice:** This deployment setup does not include user authentication. Use fictional sample data only in public demos.
