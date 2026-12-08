# Development Task Tracker (`tracker.md`)

**Project:** ResolveAI – Smart Campus Complaint Management System

**Environment:** Google Antigravity

**Reference Specs:** `ResolveAI_PRD.html`, `architecture.md`, `design.md`, `memry.md`, `rules.md`

**Execution Strategy:** End-to-End Production Build (Zero Mock Data)

## Milestone Overview & Progress

| Phase | Milestone Name | Target Scope | Status | 
| ----- | ----- | ----- | ----- | 
| **Phase 0** | Documentation & Workspace Governance | PRD, Architecture, UI/UX System, Memory, Rules, Task Tracker | `[x] Completed` | 
| **Phase 1** | Repository Scaffolding & Database Layer | Monorepo structure, MongoDB schemas, Seed scripts, Env configs | `[x] Completed` | 
| **Phase 2** | Core Backend API & Lifecycle Engine | Auth/RBAC, Complaint CRUD, State Machine FSM, Audit Trail | `[x] Completed` | 
| **Phase 3** | Decoupled Python AI Microservice | FastAPI service, Pydantic contracts, Classifier, Pytest suite | `[x] Completed` | 
| **Phase 4** | Express $\leftrightarrow$ FastAPI Integration | Resilient AI client (`2500ms` timeout), Fallback handling, Override logs | `[x] Completed` | 
| **Phase 5** | Role-Based React Frontend Application | Design tokens, Complainant Portal, Dept Queue, Admin Console | `[x] Completed` | 
| **Phase 6** | Administrative Analytics & Hardening | MongoDB aggregation pipelines, E2E verification, Security audit | `[x] Completed` | 

## Phase 1: Repository Scaffolding & Database Layer

*Goal: Initialize the three-tier + microservice folder structure and establish validated Mongoose data models.*

* [x] **T1.1 Initialize Monorepo Workspace:** Create `/client` (Vite + React + Tailwind CSS), `/server` (Node.js + Express.js), and `/ai-service` (Python + FastAPI) directories per `rules.md`.

* [x] **T1.2 Configure Environment Management:** Create `.env.example` and config loaders for `MONGO_URI`, `JWT_SECRET`, `AI_SERVICE_URL`, `AI_TIMEOUT_MS=2500`, and `PORT`.

* [x] **T1.3 Build Mongoose Schemas (`server/src/models/`):**

  * [x] `User.js`: `campusId`, `fullName`, `email`, `passwordHash`, `role` (`COMPLAINANT`, `DEPARTMENT_STAFF`, `ADMIN`), `departmentId`.

  * [x] `Department.js`: `code`, `name`, `description`, `slaHours` (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`).

  * [x] `Complaint.js`: `trackingCode` (`CMP-YYYY-XXXXX`), `title`, `description`, `campusZone`, `attachments`, `status`, `category`, `priority`, `assignedDepartment`, `aiAnalysis` subdocument, and embedded `auditLogs` array.

  * [x] `AiFeedbackLog.js`: Tracks human overrides against AI suggestions for accuracy reporting.

* [x] **T1.4 Create Database Seed Script (`server/src/seed.js`):** Populate 6 standard campus departments and sample verified accounts (`ADMIN`, `DEPARTMENT_STAFF`, `COMPLAINANT`) for immediate local testing.

**Phase 1 Exit Criteria:** Running `npm run seed` populates MongoDB cleanly with indexed collections and valid default accounts.

## Phase 2: Core Backend API & Lifecycle Engine

*Goal: Build the transactional Express.js REST API, JWT authentication, RBAC guards, and deterministic state machine.*

* [x] **T2.1 Authentication & RBAC Middleware:**

  * [x] Implement `POST /api/auth/register` and `POST /api/auth/login` with `bcrypt` password hashing and JWT token issuance.

  * [x] Implement `verifyToken` and `requireRole(...)` middlewares enforcing strict identity extraction from `req.user`.

* [x] **T2.2 Finite State Machine (`server/src/services/stateMachineService.js`):**

  * [x] Enforce valid transitions (`SUBMITTED` $\rightarrow$ `TRIAGED` $\rightarrow$ `ASSIGNED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED` $\rightarrow$ `CLOSED`, plus `REOPENED`).

  * [x] Block unauthorized role transitions (e.g., prevent `DEPARTMENT_STAFF` from directly closing tickets or `COMPLAINANT` from assigning departments).

* [x] **T2.3 Complaint Intake & Query Endpoints:**

  * [x] `POST /api/complaints`: Validate payload, generate unique `trackingCode`, handle optional image upload (`<= 5MB`), persist initial `SUBMITTED` record with `COMPLAINT_CREATED` audit entry.

  * [x] `GET /api/complaints`: Apply role-scoped filtering (own tickets for Complainants, department queue for Staff, all tickets + filters for Admin).

  * [x] `GET /api/complaints/:id`: Enforce ownership/department authorization and strip internal notes when returning to `COMPLAINANT` role.

* [x] **T2.4 Operational Mutation Endpoints:**

  * [x] `PATCH /api/complaints/:id/triage` (`ADMIN`): Confirm or override AI category/priority/department and advance status to `ASSIGNED`.

  * [x] `PATCH /api/complaints/:id/status` (`DEPARTMENT_STAFF`, `ADMIN`): Transition `ASSIGNED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED` $\rightarrow$ `CLOSED` with mandatory resolution notes.

  * [x] `POST /api/complaints/:id/reopen` (`COMPLAINANT`, `ADMIN`): Reopen disputed resolutions with mandatory reason.

**Phase 2 Exit Criteria:** All core CRUD and state transitions pass REST API tests, and invalid transitions return HTTP `400`/`403` with audit trail integrity intact.

## Phase 3: Decoupled Python AI Microservice

*Goal: Build a standalone, modular, unit-tested FastAPI triage service adhering strictly to the JSON contract in `architecture.md`.*

* [x] **T3.1 FastAPI Application Setup (`ai-service/app/`):**

  * [x] Implement `main.py` exposing `GET /health` and `POST /api/v1/analyze`.

  * [x] Implement `schemas.py` with strict Pydantic models matching the Express $\leftrightarrow$ FastAPI contract.

* [x] **T3.2 Modular Inference Engine (`ai-service/app/classifier.py`):**

  * [x] Implement category classification across the 6 canonical campus domains.

  * [x] Implement severity/priority scoring (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) with keyword/semantic hazard detection and human-readable `rationale`.

  * [x] Implement department mapping (`routingRecommendation`) and `requiresManualReview` flagging when confidence `< 0.60`.

* [x] **T3.3 Automated Pytest Suite (`ai-service/tests/`):**

  * [x] Test electrical/safety hazard detection (`CRITICAL` priority verification).

  * [x] Test ambiguous/short input fallback (`requiresManualReview: true`).

  * [x] Verify strict JSON schema compliance and sub-500ms local inference latency.

**Phase 3 Exit Criteria:** `pytest` passes 100% of unit and contract tests; FastAPI runs independently on port `8000` with live Swagger docs at `/docs`.

## Phase 4: Express $\leftrightarrow$ FastAPI Integration & Resilience

*Goal: Connect the Node.js backend to the FastAPI microservice with zero-data-loss fault tolerance.*

* [x] **T4.1 Resilient AI Client Adapter (`server/src/services/aiClientService.js`):**

  * [x] Implement HTTP client using `AbortController` with a strict `2500ms` timeout.

  * [x] On success: Update complaint `aiAnalysis` (`status: "COMPLETED"`) and transition `SUBMITTED` $\rightarrow$ `TRIAGED`.

  * [x] On timeout/error: Catch gracefully, set `aiAnalysis.status = "FAILED"`, keep ticket in `SUBMITTED` state for manual Admin review, and never fail the user's `POST /api/complaints` request.

* [x] **T4.2 Manual AI Retry & Override Logging:**

  * [x] Implement `POST /api/complaints/:id/retry-ai` (`ADMIN`) to re-run inference on tickets that failed during microservice downtime.

  * [x] Wire `PATCH /api/complaints/:id/triage` to insert records into `ai_feedback_logs` whenever an Admin overrides AI-suggested category, priority, or department.

**Phase 4 Exit Criteria:** Stopping the FastAPI server and submitting a complaint via Express succeeds (`201 Created`) with `aiAnalysis.status === "FAILED"`, and restarting FastAPI allows successful re-triage.

## Phase 5: Role-Based React Frontend Application

*Goal: Implement the civic-clarity UI/UX system in React + Tailwind CSS with real API integration.*

* [x] **T5.1 Design System Foundation (`client/src/`):**

  * [x] Configure Tailwind typography (`Inter` + `JetBrains Mono`) and semantic color tokens per `design.md`.

  * [x] Build shared atomic components: `StatusBadge`, `PriorityPill`, `AiAdvisoryCard`, `AuditTimeline`, and `FallbackAlertBanner`.

* [x] **T5.2 Authentication & Role Routing:**

  * [x] Build `AuthContext` with JWT persistence and protected route wrappers (`ComplainantRoute`, `StaffRoute`, `AdminRoute`).

  * [x] Build clean Login and Registration pages with institutional ID validation.

* [x] **T5.3 Complainant Portal (`ComplainantLayout`):**

  * [x] Build **New Complaint Form** with campus zone selector, description, and optional image preview upload.

  * [x] Build **My Complaints Dashboard** displaying tracking IDs, live status badges, and slide-over `AuditTimeline` inspection.

* [x] **T5.4 Department Staff Queue & Admin Console (`OperationsSidebarLayout`):**

  * [x] Build **Admin Triage Inbox** with filterable data table (by status, priority, category, AI status) and `520px` slide-over detail drawer.

  * [x] Integrate **`AiAdvisoryCard`** inside the Admin drawer with one-click **`Accept & Assign`** and **`Override & Reassign`** workflows.

  * [x] Build **Department Resolver View** allowing staff to filter assigned tickets, mark `In Progress`, and submit mandatory `Resolution Summary` notes.

**Phase 5 Exit Criteria:** All three user personas can log in and execute their complete end-to-end workflow in the browser with zero hardcoded mock data.

## Phase 6: Administrative Analytics & Pre-Launch Verification

*Goal: Deliver operational intelligence dashboards and execute full-stack verification.*

* [x] **T6.1 Analytics Aggregation API (`GET /api/analytics/overview`):**

  * [x] Aggregate total complaints by status, category distribution, campus zone hotspots, average resolution turnaround time, and AI recommendation acceptance vs. override rate.

* [x] **T6.2 Admin Analytics Dashboard UI:**

  * [x] Render KPI summary cards, category/department workload breakdowns, and AI triage accuracy metrics using clean Tailwind visual bars/charts.

* [x] **T6.3 End-to-End Acceptance Verification:**

  * [x] Verify Scenario A: Student submits critical electrical hazard $\rightarrow$ AI classifies `CRITICAL` $\rightarrow$ Admin confirms department $\rightarrow$ Staff resolves $\rightarrow$ Admin closes.

  * [x] Verify Scenario B: Admin overrides misclassified AI suggestion $\rightarrow$ Override logged in `ai_feedback_logs` and reflected in AI accuracy metrics.

  * [x] Verify Scenario C: AI service offline during submission $\rightarrow$ Zero data loss $\rightarrow$ Admin manual triage succeeds.

  * [x] Verify Scenario D: Unauthorized cross-role API attempts (`COMPLAINANT` calling admin triage route) return `403 Forbidden`.

**Phase 6 Exit Criteria:** All 4 end-to-end verification scenarios pass cleanly; documentation and codebase are ready for deployment and live demonstration.