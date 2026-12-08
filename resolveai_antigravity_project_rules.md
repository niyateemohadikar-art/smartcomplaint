# Google Antigravity Project Rules (`rules.md`)

**Project:** ResolveAI – Smart Campus Complaint Management System  
**Workspace Governance:** Mandatory Engineering & AI Behavioral Guardrails  
**Reference Specs:** `ResolveAI_PRD.html`, `architecture.md`, `design.md`, `memry.md`

---

## 1. Core Workspace Directives

1. **Production-First Execution:** Never generate static prototypes, hardcoded mock JSON arrays in UI components, or simulated `setTimeout` API responses. Every feature must wire end-to-end across React $\rightarrow$ Express.js $\rightarrow$ MongoDB (and FastAPI where applicable).
2. **Strict Adherence to Locked Stack:**
   - **Frontend (`/client`):** React.js + Vite + JavaScript (ES6+) + Tailwind CSS. Do not introduce TypeScript, Redux, or heavy UI component libraries that conflict with Tailwind utility tokens in `design.md`.
   - **Backend (`/server`):** Node.js + Express.js + Mongoose ODM.
   - **AI Service (`/ai-service`):** Python 3.11+ + FastAPI + Pydantic + Uvicorn.
3. **Single Source of Truth:** Before creating or modifying any database model, API route, or frontend dropdown, verify exact enum strings against Section 4 of `memry.md` (`COMPLAINANT`, `DEPARTMENT_STAFF`, `ADMIN`, lifecycle states, and standardized categories).

---

## 2. Canonical Monorepo Directory Structure

All generated code must conform to this exact workspace layout:

```text
resolveai/
├── client/                         # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/                    # Axios/Fetch wrappers with JWT interceptors
│   │   ├── components/             # Reusable UI (StatusBadge, PriorityPill, AiAdvisoryCard, AuditTimeline)
│   │   ├── context/                # AuthContext (JWT decoding & role state)
│   │   ├── layouts/                # ComplainantLayout, OperationsSidebarLayout
│   │   ├── pages/                  # Role-specific views (StudentPortal, AdminTriage, DeptQueue, Analytics)
│   │   └── utils/                  # Formatters, constant enums, validation helpers
├── server/                         # Node.js + Express.js + MongoDB
│   ├── src/
│   │   ├── config/                 # DB connection, env validation
│   │   ├── controllers/            # Route handlers (auth, complaints, triage, analytics)
│   │   ├── middleware/             # authMiddleware (JWT), roleGuard, errorHandler, uploadConfig
│   │   ├── models/                 # Mongoose schemas (User, Complaint, Department, AiFeedbackLog)
│   │   ├── routes/                 # Express routers (/api/auth, /api/complaints, /api/analytics)
│   │   └── services/               # aiClientService (2500ms timeout adapter), stateMachineService
├── ai-service/                     # Python + FastAPI
│   ├── app/
│   │   ├── main.py                 # FastAPI entrypoint (/health, /api/v1/analyze)
│   │   ├── schemas.py              # Pydantic request/response contracts
│   │   ├── classifier.py           # Modular category, priority & department inference logic
│   │   └── config.py               # Confidence thresholds & department mapping rules
│   ├── tests/                      # Pytest unit & contract tests
│   └── requirements.txt
└── docs/                           # PRD, architecture.md, design.md, memry.md, rules.md
```

---

## 3. AI Governance & Microservice Rules (Non-Negotiable)

1. **Human-in-the-Loop Enforcement:**
   - The Python FastAPI service is **strictly advisory**. It must never mutate MongoDB directly and must never output commands that automatically close, reject, or penalize a complaint.
   - Only an authenticated `ADMIN` user calling `PATCH /api/complaints/:id/triage` can confirm department assignment or transition a ticket to `ASSIGNED`.
2. **Bounded Latency & Graceful Fallback:**
   - All Express calls to FastAPI in `server/src/services/aiClientService.js` must use an `AbortController` with a strict `2500ms` timeout.
   - Complaints must **always** be persisted in MongoDB (`status: "SUBMITTED"`) *before* calling FastAPI. If FastAPI fails, times out, or returns an invalid payload, catch the error gracefully, set `aiAnalysis.status = "FAILED"`, and return HTTP `201 Created` to the complainant without exposing internal microservice stack traces.
3. **Replaceable Inference Engine:**
   - Keep `ai-service/app/classifier.py` cleanly separated from FastAPI HTTP routing (`main.py`) so the underlying classification model (rule-based/TF-IDF/embedding/LLM) can be swapped or unit-tested independently via `pytest`.

---

## 4. Backend & Security Rules (`/server`)

1. **Server-Side RBAC & Ownership Checks:**
   - Never trust client-supplied `userId` or `role` fields in request bodies; always extract identity from verified `req.user` JWT claims.
   - `COMPLAINANT` users may only read (`GET /api/complaints/:id`) or reopen (`POST /api/complaints/:id/reopen`) tickets where `complaint.submittedBy === req.user.id`.
   - `DEPARTMENT_STAFF` users may only view and update tickets assigned to their `req.user.departmentId`.
2. **State Machine Integrity:**
   - All status mutations must pass through `stateMachineService.validateTransition(currentStatus, nextStatus, actorRole)`. Reject invalid transitions with HTTP `400 Bad Request`.
   - Every successful mutation must append an entry to `complaint.auditLogs` inside the same database save operation.
3. **Sanitization & Error Handling:**
   - Strip internal administrative notes from `auditLogs` when serializing complaint responses for `COMPLAINANT` users.
   - Use a centralized Express error-handling middleware returning consistent JSON: `{ success: false, message: "...", code: "..." }`.

---

## 5. Frontend & UI/UX Rules (`/client`)

1. **Strict Visual Token Compliance (`design.md`):**
   - Viewport canvas: `bg-slate-50`; elevated cards/drawers: `bg-white border border-slate-200`.
   - Primary civic actions: `bg-blue-600 hover:bg-blue-700 text-white`.
   - AI advisory indicators: `bg-violet-50 border-violet-200 text-violet-800` (always display confidence percentage and model version).
   - Tracking IDs (`CMP-YYYY-XXXXX`): Always render in `font-mono`.
2. **Resilient UI States:**
   - Every data-fetching view must implement explicit **Loading** (skeleton/spinner), **Empty** (clear guidance CTA), and **Error** (retry action) states.
   - Admin detail drawers must render the fallback banner and **`Retry AI Analysis`** trigger whenever `aiAnalysis.status === "FAILED"`.

---

## 6. Code Quality & Verification Protocol

1. **No Partial Placeholders:** Never leave `// TODO: implement logic here` in generated files. Write complete, runnable functions and components.
2. **Contract Verification:** Whenever modifying API routes or FastAPI schemas, verify that request/response field names match across `ai-service/app/schemas.py`, `server/src/services/aiClientService.js`, and `client/src/api/`.
3. **Incremental Testability:** Include seed scripts (`server/src/seed.js`) for initial departments and test role accounts (`ADMIN`, `DEPARTMENT_STAFF`, `COMPLAINANT`) plus `pytest` suites for FastAPI so every tier can be verified immediately upon build.