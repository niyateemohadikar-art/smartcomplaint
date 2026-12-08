# ResolveAI – Smart Campus Complaint Management System

A production-grade, human-in-the-loop smart campus complaint management platform built across three decoupled tiers plus an independent Python AI triage microservice.

## Architecture

- **`client/`** — React 18 + Vite + Tailwind CSS SPA with role-adapted portals (`COMPLAINANT`, `DEPARTMENT_STAFF`, `ADMIN`).
- **`server/`** — Node.js + Express.js + Mongoose ODM REST API enforcing JWT RBAC, input sanitization, file upload hardening, deterministic finite state machine (`stateMachineService`), and a bounded `2500ms` AI client (`aiClientService`) with zero-data-loss fallback.
- **`ai-service/`** — Python 3.12 + FastAPI + Pydantic strictly advisory NLP triage microservice (`GET /health`, `POST /api/v1/analyze`).

## Quick Start

1. **Configure Environment Files**
   Copy each `.env.example` into `.env` inside `server/`, `client/`, and `ai-service/` and set `MONGO_URI` and a strong `JWT_SECRET`.

2. **Start the Python AI Microservice (`port 8000`)**
   ```powershell
   cd ai-service
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
   Swagger docs: `http://127.0.0.1:8000/docs`

3. **Seed MongoDB & Start the Express API (`port 5000`)**
   ```powershell
   cd server
   npm run seed
   npm run dev
   ```

4. **Start the React Frontend (`port 5173`)**
   ```powershell
   cd client
   npm run dev
   ```

## Verification Suites

- **Server & E2E Tests (Phases 1, 2, 4, 6):** `cd server; npm test`
- **AI Microservice Contract Tests (Phase 3):** `cd ai-service; .\.venv\Scripts\python.exe -m pytest -v`
- **Frontend Production Build (Phase 5):** `cd client; npm run build`

## Seeded Demo Accounts

Default demo password is read from `SEED_USER_PASSWORD` (defaults to `ResolveAI@2026` in `server/src/seed.js`):
- **Admin:** `admin@campus.edu` (`ADM2026001`)
- **Department Staff (Electrical & Civil Works):** `staff.elec@campus.edu` (`STF2026001`)
- **Department Staff (IT & Network Services):** `staff.it@campus.edu` (`STF2026002`)
- **Complainant (Student):** `aarav.sharma@campus.edu` (`STU2024089`)
