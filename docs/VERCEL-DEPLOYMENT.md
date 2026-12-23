# Vercel & Neon PostgreSQL Deployment Guide

This guide walks through deploying the **Student Management System** using **two free Vercel projects** from the same GitHub repository (`arathana29/Full-Stack-Web-Dev`) and **Neon PostgreSQL** (free tier) for the cloud database.

---

## 1. Neon Account and Database Setup

1. Create a free account at [Neon](https://neon.tech/) (no credit card required on the free plan).
2. Create a new project (e.g., `student-management-demo`) using PostgreSQL 17 (or 16) in the region closest to your Vercel deployment (for example, `us-east-1` or `aws-ap-southeast-1`).
3. In the Neon Console, click **Connect** and copy **two** connection strings:
   - **Pooled connection string** (hostname contains `-pooler`, e.g. `postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require`) — use this for **Vercel Backend (`DATABASE_URL`)**.
   - **Direct connection string** (hostname without `-pooler`) — use this for running schema initialization / `psql` commands if needed.

> **Security Note:** Never commit your Neon connection string or password to Git, and never put `DATABASE_URL` into any `VITE_*` frontend environment variable.

---

## 2. Database Schema Initialization Instructions

Initialize your Neon database safely using the existing schema (`backend/database/schema.sql`) and optional fictional demo seed data (`backend/database/seed.sql`). Neither script drops tables or deletes existing data.

### Option A: Using the Neon SQL Editor (Easiest, No Local `psql` Required)

1. Open your Neon project and go to **SQL Editor**.
2. Copy and run the contents of `backend/database/schema.sql` to create the `students` table, constraints, and `set_students_updated_at` trigger.
3. *(Optional, for a populated public demo)* Copy and run `backend/database/seed.sql` to insert 6 **fictional** demo student records (`ON CONFLICT DO NOTHING` prevents duplicates and aligns the identity sequence).

### Option B: Using Node.js from Your Machine

Temporarily pass your Neon **Direct** connection string in your shell (without writing it to Git):

```powershell
# PowerShell example (from backend/)
cd backend
$env:DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"
npm run db:seed
Remove-Item Env:DATABASE_URL
```

Or schema-only without seed rows:

```powershell
npm run db:init
```

---

## 3. Exact Environment Variable Names

### Backend Vercel Project (`Root Directory: backend`)

| Variable | Required | Example Value | Notes |
|---|---|---|---|
| `DATABASE_URL` | **Yes** | `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require` | Use Neon's **pooled** (`-pooler`) URL |
| `DB_SSL` | **Yes** | `true` | Enables TLS for Neon PostgreSQL |
| `CORS_ORIGIN` | **Yes** | `https://your-frontend.vercel.app` | Comma-separated allowed origins; never `*` in production |
| `NODE_ENV` | Recommended | `production` | Enforces strict production CORS behavior |
| `DB_POOL_MAX` | Optional | `2` | Defaults to `2` on Vercel serverless |

### Frontend Vercel Project (`Root Directory: .`)

| Variable | Required | Example Value | Notes |
|---|---|---|---|
| `VITE_API_BASE_URL` | **Yes** | `https://your-backend.vercel.app` | Deployed Backend Vercel URL (no trailing slash) |

> **Never add `DATABASE_URL`, `DB_PASSWORD`, or any database credentials to the Frontend Vercel project.**

---

## 4. Vercel Backend Deployment Steps (Project 2)

Deploy the backend **first** so you have its live URL for `VITE_API_BASE_URL`.

1. Sign in to [Vercel](https://vercel.com/) with GitHub and click **Add New → Project**.
2. Import your `arathana29/Full-Stack-Web-Dev` repository.
3. Configure Project Settings:
   - **Project Name**: e.g., `student-management-api`
   - **Root Directory**: Click **Edit** and select `backend`
   - **Framework Preset**: `Other` (or `Express` if offered; `backend/vercel.json` routes all requests to `backend/api/index.js`)
   - **Build Command**: Leave empty / default
   - **Output Directory**: Leave empty / default
   - **Node.js Version**: `22.x` (automatically read from `backend/package.json` `engines.node`)
4. Add the Backend Environment Variables from Section 3 (`DATABASE_URL`, `DB_SSL=true`, `NODE_ENV=production`, and initially a temporary `CORS_ORIGIN=http://localhost:5173`).
5. Click **Deploy**.
6. Once deployed, copy the backend URL (e.g., `https://student-management-api.vercel.app`) and verify:
   - `GET https://student-management-api.vercel.app/` → returns API status JSON (`200 OK`)
   - `GET https://student-management-api.vercel.app/api/health` → returns `{"success":true,"status":"healthy","database":"connected"}`

---

## 5. Vercel Frontend Deployment Steps (Project 1)

1. In Vercel, click **Add New → Project** again and import the **same** `arathana29/Full-Stack-Web-Dev` repository.
2. Configure Project Settings:
   - **Project Name**: e.g., `student-management-portal`
   - **Root Directory**: Leave as `./` (repository root)
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the Frontend Environment Variable:
   - `VITE_API_BASE_URL` = `https://student-management-api.vercel.app` (your actual backend URL from Step 4, with **no trailing slash**)
4. Click **Deploy**.
5. Copy your new Frontend URL (e.g., `https://student-management-portal.vercel.app`).

---

## 6. Correct Vercel Root Directory Settings

| Vercel Project | Root Directory | Config Used |
|---|---|---|
| **Frontend** | `.` (repository root) | `package.json`, `vite.config.js`, `vercel.json` (SPA rewrite to `/index.html`) |
| **Backend** | `backend` | `backend/package.json`, `backend/vercel.json`, `backend/api/index.js` |

Because each Vercel project scopes its root directory independently, the two `vercel.json` files do not conflict.

---

## 7. CORS Configuration

1. Go back to your **Backend** Vercel project → **Settings → Environment Variables**.
2. Update `CORS_ORIGIN` to include your deployed frontend origin (and optionally local dev if testing locally against the cloud API):
   ```text
   https://student-management-portal.vercel.app
   ```
   *(Or comma-separated: `https://student-management-portal.vercel.app,http://localhost:5173` — avoid trailing slashes.)*
3. **Redeploy** the Backend project (Deployments → `...` → **Redeploy**) so the updated `CORS_ORIGIN` takes effect.

---

## 8. How to Connect Frontend and Backend

- The frontend reads `import.meta.env.VITE_API_BASE_URL` inside `src/services/studentApi.js`.
- Every `fetch` call targets `${VITE_API_BASE_URL}/api/...`.
- Remember: Vite bakes `VITE_*` variables into static JS at **build time**. Whenever you change `VITE_API_BASE_URL` in Vercel, trigger a **Redeploy** of the Frontend project.

---

## 9. How to Test the Live Website

1. Open your Frontend URL (`https://student-management-portal.vercel.app`).
2. Confirm the sidebar footer shows **PostgreSQL Connected** and **Public Demo Mode**.
3. On **Dashboard (`/`)**, verify Total Students, Departments, Recently Registered counts, charts, and Recent Registrations load from Neon.
4. Go to **Student Directory (`/students`)**, test search, department/year filters, sorting, and pagination.
5. Refresh the browser directly on `/students` and `/students/new` to confirm Vercel SPA routing works without 404s.
6. Register a fictional demo student (e.g. `DEMO2026_999`), view their profile (`/students/:id`), refresh the page, edit a field, verify `Last Updated` advances, and then delete the test record.

---

## 10. Troubleshooting Common Errors

- **CORS error in browser console (`blocked by CORS policy`)**:
  Verify `CORS_ORIGIN` in the Backend Vercel project matches your exact Frontend `https://...` URL (no trailing `/`) and that you redeployed the backend after editing env vars.
- **`Backend API URL is not configured` on Frontend**:
  Add `VITE_API_BASE_URL` in the Frontend Vercel project and trigger a new build/redeploy.
- **404 on page refresh (`/students/1` or `/students/new`)**:
  Ensure root `vercel.json` is deployed with the Frontend project (`Root Directory: .`).
- **500 / 503 database error on Backend**:
  Check `DATABASE_URL` in the Backend project uses Neon's `-pooler` connection string with `?sslmode=require`, `DB_SSL=true`, and that `backend/database/schema.sql` was run on the target Neon database (`neondb`).
- **Slow first request after 5+ minutes idle**:
  Normal on Neon free tier — Neon suspends inactive compute and wakes up automatically in ~1–3 seconds.

---

## 11. Free-Tier & Public Demo Limitations

- **No authentication**: Anyone visiting the public demo URL can view, create, edit, or delete demo records. Use **fictional data only**.
- **Best-effort in-memory rate limiting**: Express limits bursts per serverless function instance (`120` reads/min, `30` writes/min per IP) and payload size (`16KB`), which resets across cold starts and does not replace a distributed store like Redis.
- **Neon Free Tier**: Compute auto-suspends after inactivity (causing a brief cold-start delay on first query) and has free-tier storage/compute hour quotas.
- **Vercel Hobby Tier**: Serverless execution duration and monthly bandwidth/invocation limits apply; no persistent local filesystem or WebSockets.

---

## 12. How to Continue Local Development

Local PostgreSQL and Vite dev proxy continue working identically:

```powershell
# Terminal 1 — Local Backend (uses backend/.env with DB_HOST/DB_PASSWORD or DATABASE_URL)
cd C:\Users\91882\Desktop\Full-Stack-Web-Dev\backend
npm run dev

# Terminal 2 — Local Frontend (proxies /api/* to http://localhost:5000)
cd C:\Users\91882\Desktop\Full-Stack-Web-Dev
npm run dev
```

*(Keep `VITE_API_BASE_URL` unset or set to `http://localhost:5000` locally; never commit `.env` or `backend/.env`.)*

---

## 13. Manual Steps You Must Complete

1. Commit and push your updated repository to GitHub (`arathana29/Full-Stack-Web-Dev`).
2. Create the free Neon PostgreSQL project and run `backend/database/schema.sql` (and optionally `backend/database/seed.sql`).
3. Create the **Backend** Vercel project (`Root Directory: backend`), configure its env vars, and deploy.
4. Create the **Frontend** Vercel project (`Root Directory: .`), set `VITE_API_BASE_URL` to the Backend URL, and deploy.
5. Update `CORS_ORIGIN` on the Backend Vercel project to your live Frontend URL and redeploy the Backend.
6. Verify the live site end-to-end.
