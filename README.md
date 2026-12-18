# ResolveAI – Smart Campus Complaint Management System

A production-grade, human-in-the-loop smart campus complaint management platform built across three decoupled tiers plus an independent Python AI triage microservice.

## Architecture

- **`client/`** — React 18 + Vite + Tailwind CSS SPA with role-adapted portals (`COMPLAINANT`, `DEPARTMENT_STAFF`, `ADMIN`).
- **`server/`** — Node.js + Express.js + Mongoose ODM REST API enforcing JWT RBAC, input sanitization, file upload hardening, deterministic finite state machine (`stateMachineService`), and a bounded `2500ms` AI client (`aiClientService`) with zero-data-loss fallback.
- **`ai-service/`** — Python 3.12 + FastAPI + Pydantic strictly advisory NLP triage microservice (`GET /health`, `POST /api/v1/analyze`).

## Prerequisites

- Node.js 20 or newer and npm
- Python 3.12
- MongoDB running locally or a MongoDB connection string

## Quick Start

1. **Clone the repository and install dependencies**
   ```powershell
   git clone https://github.com/niyateemohadikar-art/resolveai.git
   cd resolveai
   npm run install:all
   py -3.12 -m venv ai-service\.venv
   ai-service\.venv\Scripts\python.exe -m pip install -r ai-service\requirements.txt
   ```

2. **Configure local environment files**
   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   Copy-Item ai-service\.env.example ai-service\.env
   ```
   Set a strong, unique `JWT_SECRET` and `SEED_USER_PASSWORD` in `server\.env`. Set `MONGO_URI` if MongoDB is not using the local default.

3. **Start the AI service (`port 8000`)**
   ```powershell
   cd ai-service
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```
   Swagger docs: `http://127.0.0.1:8000/docs`

4. **Seed MongoDB and start the Express API (`port 5000`)**
   ```powershell
   cd server
   npm run seed
   npm run dev
   ```

5. **Start the React frontend (`port 5173`)**
   ```powershell
   cd client
   npm run dev
   ```

## Demo Accounts

`npm run seed` creates the following demo accounts. Use the `SEED_USER_PASSWORD` value configured in `server\.env` for each account:
- **Admin:** `admin@campus.edu` (`ADM2026001`)
- **Department Staff (Electrical & Civil Works):** `staff.elec@campus.edu` (`STF2026001`)
- **Department Staff (IT & Network Services):** `staff.it@campus.edu` (`STF2026002`)
- **Complainant (Student):** `aarav.sharma@campus.edu` (`STU2024089`)

These are demo accounts; do not use them or demo credentials in a production deployment.

## Verification

Run commands from the repository root:

```powershell
npm test
npm run build
ai-service\.venv\Scripts\python.exe -m pytest -v ai-service
```
