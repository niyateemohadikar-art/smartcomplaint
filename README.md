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

## Deploy to Vercel

The repository contains three independently deployable services. Create three Vercel projects from this same GitHub repository and set each project's **Root Directory**:

| Service | Root Directory | Runtime |
| --- | --- | --- |
| Frontend | `client` | Vite |
| REST API | `server` | Node.js / Express |
| AI triage | `ai-service` | Python / FastAPI |

Vercel detects the Vite and FastAPI builds. The Express app exports a Vercel-compatible handler while retaining its local `npm run dev` workflow. The SPA fallback in `client/vercel.json` supports direct navigation to client routes.

### Configure project environment variables

- **AI triage project:** `AI_MODEL_VERSION` and `AI_CONFIDENCE_THRESHOLD` are optional; defaults are `v1.0.0` and `0.60`.
- **REST API project:** set `MONGO_URI` to a MongoDB Atlas connection string, `JWT_SECRET` to a strong unique value, `AI_SERVICE_URL` to the AI project's base URL, and `CLIENT_ORIGIN` to the frontend's exact production origin (for example, `https://resolveai-client.vercel.app`). Set `MAX_UPLOAD_MB=4`.
- **Frontend project:** set `VITE_API_BASE_URL` to the API's base URL plus `/api` (for example, `https://resolveai-api.vercel.app/api`) and `VITE_MAX_UPLOAD_MB=4`.

Create a MongoDB Atlas database and allow the API project's network access using the appropriate Vercel networking option for your plan. Do not commit credentials or paste them into source files.

### Enable evidence uploads

The API uses local disk storage during development and Vercel Blob in Vercel deployments. Create a **public** Blob store, connect it to the REST API project, and provide its `BLOB_READ_WRITE_TOKEN` to that project. Configure both upload-size variables above as `4`; this keeps the multipart request within Vercel Function's request-body limit. Evidence is stored as public Blob URLs, matching the current app's public attachment behavior.

### Seed the production database

After setting `MONGO_URI` and `SEED_USER_PASSWORD`, run the seed script once against the Atlas database:

```powershell
npm --prefix server run seed
```

Do not enable `SEED_ON_BOOT` for the deployed API.

## Verification

Run commands from the repository root:

```powershell
npm test
npm run build
Push-Location ai-service
.\.venv\Scripts\python.exe -m pytest -v
Pop-Location
```
