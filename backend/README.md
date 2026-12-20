# Student Management REST API

### Project Overview

A RESTful backend API built with **Node.js**, **Express.js**, and **PostgreSQL** (`pg`) to manage student records. It implements full CRUD operations (Create, Read, Update, Delete), parameterized SQL queries (`$1, $2, ...`), `RETURNING` clauses, input validation, duplicate record checks, centralized error handling, and an importable Postman test collection.

### Objectives

- Build a modular Node.js and Express.js REST API following clean separation of concerns (routes, controllers, database config, middleware, validation).
- Connect to PostgreSQL 17 using the native `pg` connection pool and environment variables.
- Implement complete CRUD endpoints backed by real relational database persistence and parameterized SQL queries.
- Enforce data integrity through input validation, unique constraints (`student_id`, `email`), and automatic `updated_at` timestamp tracking.
- Verify all endpoints with an automated test suite and an importable Postman/Newman collection.

### Features

- Student registration (`POST /api/students`)
- Retrieve students with optional search, filtering, sorting, and pagination (`GET /api/students`)
- Student statistics and recent registrations (`GET /api/students/stats`)
- Database health check (`GET /api/health`)
- Retrieve student by ID (`GET /api/students/:id`)
- Update student details (`PUT /api/students/:id`)
- Delete student (`DELETE /api/students/:id`)
- PostgreSQL database integration using `pg` connection pooling (`Pool`)
- Automatic `updated_at` timestamp updates via PostgreSQL trigger
- Input validation (required fields, email format, 10-digit Indian mobile numbers, date validation, unique student IDs and emails)
- Configurable CORS origins (`CORS_ORIGIN`) and centralized error handling (`200`, `201`, `400`, `403`, `404`, `409`, `500`)
- Postman API testing collection

### Technology Stack

- Node.js (CommonJS)
- Express.js
- PostgreSQL
- `pg` (node-postgres)
- `dotenv`
- `cors`
- Postman

### Prerequisites

Install the following before running the API:

- **Node.js** (v18+ recommended) – https://nodejs.org/
- **PostgreSQL Server** (with `psql` / pgAdmin 4) – https://www.postgresql.org/download/
- **Postman** (for testing endpoints) – https://www.postman.com/downloads/

### Installation Instructions

1. Clone the repository and install dependencies:

```bash
git clone <your-repository-url>
cd student-management-api
npm install
```

2. Create the PostgreSQL database `student_management` using `psql` or pgAdmin 4:

```bash
psql -U postgres -c "CREATE DATABASE student_management;"
```

3. Execute `database/schema.sql` against the `student_management` database to create the `students` table and `updated_at` trigger:

```bash
psql -U postgres -d student_management -f database/schema.sql
```

*(Or open pgAdmin 4 Query Tool on `student_management`, paste the contents of `database/schema.sql`, and execute it.)*

4. Configure your `.env` file (copy `.env.example` to `.env`) with your local PostgreSQL credentials:

```env
PORT=5000
CORS_ORIGIN=http://localhost:5173
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_NAME=student_management
```

5. Start the backend server using the commands below.

### Database Schema

Table: `students` (in database `student_management`)

| Column | Type | Constraints / Default | Description |
|---|---|---|---|
| `id` | `INTEGER` | `GENERATED ALWAYS AS IDENTITY PRIMARY KEY` | Auto-generated primary key |
| `student_id` | `VARCHAR(30)` | `NOT NULL`, `UNIQUE` (`uq_students_student_id`) | Student register number |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Student full name |
| `email` | `VARCHAR(150)` | `NOT NULL`, `UNIQUE` (`uq_students_email`) | Student email address |
| `phone` | `VARCHAR(15)` | `NOT NULL` | 10-digit Indian mobile number |
| `department` | `VARCHAR(100)` | `NOT NULL` | Academic department |
| `year` | `VARCHAR(20)` | `NOT NULL` | Academic year |
| `date_of_birth` | `DATE` | `NOT NULL` | Date of birth (`YYYY-MM-DD`) |
| `gender` | `VARCHAR(30)` | Nullable | Student gender |
| `address` | `TEXT` | Nullable | Residential address |
| `created_at` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Updated automatically on `UPDATE` via `set_students_updated_at` trigger |

### Running the Project

Development mode (with `nodemon` auto-reload):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

When connected successfully, the terminal logs:

```text
PostgreSQL database connected successfully
Server running on port 5000
```

### API Documentation

#### Root Status
- **GET** `/`
- **Response (`200 OK`)**:

```json
{
  "success": true,
  "message": "Student Management REST API is running",
  "endpoints": {
    "students": "/api/students"
  }
}
```

#### Register Student
- **POST** `/api/students`
- **Request Body**:

```json
{
  "student_id": "STU001",
  "full_name": "Arathana RK",
  "email": "student@example.com",
  "phone": "9876543210",
  "department": "Artificial Intelligence and Data Science",
  "year": "3rd Year",
  "date_of_birth": "2006-05-15",
  "gender": "Female",
  "address": "Chennai, Tamil Nadu"
}
```

- **Response (`201 Created`)**:

```json
{
  "success": true,
  "message": "Student registered successfully",
  "data": {
    "id": 1,
    "student_id": "STU001",
    "full_name": "Arathana RK",
    "email": "student@example.com",
    "phone": "9876543210",
    "department": "Artificial Intelligence and Data Science",
    "year": "3rd Year",
    "date_of_birth": "2006-05-15",
    "gender": "Female",
    "address": "Chennai, Tamil Nadu",
    "created_at": "2026-12-12T08:00:00.000Z",
    "updated_at": "2026-12-12T08:00:00.000Z"
  }
}
```

#### Retrieve All Students
- **GET** `/api/students`
- **Response (`200 OK`)**:

```json
{
  "success": true,
  "message": "Students retrieved successfully",
  "count": 1,
  "data": [
    {
      "id": 1,
      "student_id": "STU001",
      "full_name": "Arathana RK",
      "email": "student@example.com",
      "phone": "9876543210",
      "department": "Artificial Intelligence and Data Science",
      "year": "3rd Year",
      "date_of_birth": "2006-05-15",
      "gender": "Female",
      "address": "Chennai, Tamil Nadu",
      "created_at": "2026-12-12T08:00:00.000Z",
      "updated_at": "2026-12-12T08:00:00.000Z"
    }
  ]
}
```

#### Retrieve Student by ID
- **GET** `/api/students/:id`
- **Response (`200 OK`)** or `400 Bad Request` (invalid ID) / `404 Not Found`:

```json
{
  "success": true,
  "message": "Student retrieved successfully",
  "data": {
    "id": 1,
    "student_id": "STU001",
    "full_name": "Arathana RK",
    "email": "student@example.com",
    "phone": "9876543210",
    "department": "Artificial Intelligence and Data Science",
    "year": "3rd Year",
    "date_of_birth": "2006-05-15",
    "gender": "Female",
    "address": "Chennai, Tamil Nadu",
    "created_at": "2026-12-12T08:00:00.000Z",
    "updated_at": "2026-12-12T08:00:00.000Z"
  }
}
```

#### Update Student
- **PUT** `/api/students/:id`
- **Request Body**: Same JSON fields as `POST /api/students`.
- **Response (`200 OK`)**:

```json
{
  "success": true,
  "message": "Student updated successfully",
  "data": {
    "id": 1,
    "student_id": "STU001",
    "full_name": "Arathana RK",
    "email": "student@example.com",
    "phone": "9876543210",
    "department": "Artificial Intelligence and Data Science",
    "year": "4th Year",
    "date_of_birth": "2006-05-15",
    "gender": "Female",
    "address": "Bengaluru, Karnataka",
    "created_at": "2026-12-12T08:00:00.000Z",
    "updated_at": "2026-12-12T08:05:00.000Z"
  }
}
```

#### Delete Student
- **DELETE** `/api/students/:id`
- **Response (`200 OK`)**:

```json
{
  "success": true,
  "message": "Student deleted successfully"
}
```

### HTTP Status Codes

| Status Code | Meaning | When Returned |
|---|---|---|
| `200` | OK | Successful `GET`, `PUT`, or `DELETE` request |
| `201` | Created | Student registered successfully (`POST /api/students`) |
| `400` | Bad Request | Validation failure, invalid `:id`, or malformed JSON |
| `404` | Not Found | Student record or route does not exist |
| `409` | Conflict | Duplicate `student_id` or `email` |
| `500` | Internal Server Error | Database connection outage or unexpected server error |

### Testing

#### Automated Test Suite

Run the built-in Node test suite (`tests/api.test.js`):

```bash
npm test
```

The test suite verifies API health, input validation rules, invalid JSON/ID error handling, PostgreSQL connectivity, full CRUD persistence, `updated_at` trigger behavior, duplicate `student_id` / `email` rejection, and automatic cleanup of test records.

#### Postman Testing

1. Open **Postman** and click **Import**.
2. Select `postman/Student-Management-API.postman_collection.json`.
3. The collection uses `{{baseUrl}}` (default `http://localhost:5000`) and `{{studentDbId}}` (default `1`, automatically updated when running **2. Register Student**).
4. Run all 11 requests in order (`1` through `11`, or use Postman's **Collection Runner**) while the Express server and PostgreSQL are running.
5. You can also run the collection from the command line using Newman:

```bash
npx newman run postman/Student-Management-API.postman_collection.json
```

### Project Structure

```text
student-management-api/
├── config/
│   └── db.js                 # PostgreSQL connection pool and startup connectivity check
├── controllers/
│   └── studentController.js  # CRUD controller functions using parameterized $1..$N SQL
├── database/
│   └── schema.sql            # PostgreSQL table schema and updated_at trigger
├── middleware/
│   └── errorHandler.js       # 404 handler and centralized PostgreSQL/JSON error middleware
├── postman/
│   └── Student-Management-API.postman_collection.json
├── routes/
│   └── studentRoutes.js      # Express router for /api/students endpoints
├── tests/
│   └── api.test.js           # Automated API validation and PostgreSQL CRUD test suite
├── utils/
│   └── validation.js         # Input validation and ID parsing helpers
├── .env                      # Local environment configuration (ignored by Git)
├── .env.example              # Sample environment configuration template
├── .gitignore                # Git ignore rules
├── package.json              # Scripts and dependencies
├── README.md                 # Project documentation
└── server.js                 # Express app initialization and server startup
```

### Future Enhancements

- React frontend integration
- Authentication and authorization
- Pagination
- Student filtering and search query parameters
- Admin dashboard
- CSV export
