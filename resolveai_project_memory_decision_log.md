# Project Memory & Development Decision Log (`memry.md`)

**Project:** ResolveAI – Smart Campus Complaint Management System  
**Environment:** Google Antigravity  
**Current Phase:** Foundation & Specification Complete  
**Last Updated:** December 8, 2026  

---

## 1. Core Project Identity & Mission
* **What We Are Building:** A centralized, production-grade smart campus complaint management platform designed for real operational usage across students, faculty, department technicians, and campus administrators.
* **What We Are NOT Building:** A static frontend prototype, a hardcoded demo, or an autonomous AI system that replaces human administrative accountability.
* **Primary Operational Loop:** Structured Complaint Intake $\rightarrow$ Advisory AI Triage (Classification, Priority, Department Recommendation) $\rightarrow$ Human Administrative Verification & Assignment $\rightarrow$ Departmental Resolution $\rightarrow$ Audited Closure & Campus Analytics.

---

## 2. Locked Technology Stack & Rationale
Every architectural choice is locked to prevent drift during implementation:

| Layer | Locked Choice | Why It Was Chosen (Decision Rationale) |
| :--- | :--- | :--- |
| **Frontend** | React.js + Vite + JavaScript (ES6+) + Tailwind CSS | Fast build times, component reusability, zero TypeScript overhead for rapid hackathon iteration while preserving strict runtime prop/payload validation, and utility-first responsive styling. |
| **Backend API** | Node.js + Express.js | Non-blocking I/O ideal for orchestrating REST requests, JWT RBAC enforcement, and bounded HTTP calls to the AI service. |
| **Database** | MongoDB (Mongoose ODM) | Flexible document model allows embedding chronological `auditLogs` and advisory `aiAnalysis` metadata directly inside `complaints` for atomic updates. |
| **AI Microservice** | Python + FastAPI + Pydantic | Decouples NLP/ML inference from the Node.js event loop, provides automatic OpenAPI/JSON schema validation, and allows independent testing and model replacement. |

---

## 3. Architectural Decision Records (ADRs)

### ADR-001: Decoupled AI Microservice over In-Process ML
* **Context:** Integrating AI classification directly inside Node.js creates dependency conflicts, blocks the event loop during inference, and makes swapping models risky.
* **Decision:** Deploy the AI triage engine as a standalone Python FastAPI microservice communicating exclusively via versioned JSON over HTTP (`POST /api/v1/analyze`).
* **Consequence:** Express.js treats FastAPI as an external advisory dependency with a strict `2500ms` timeout.

### ADR-002: Human-in-the-Loop AI Governance
* **Context:** Campus complaints often involve sensitive safety, academic, or interpersonal issues where false-positive AI routing or premature auto-closure could cause institutional harm.
* **Decision:** The AI microservice is strictly read-only/advisory. It outputs `suggestedCategory`, `suggestedPriority`, `suggestedDepartmentCode`, and `confidenceScore`. Only authenticated human `ADMIN` users can confirm assignments, override AI labels, or transition tickets to `CLOSED`.
* **Consequence:** All human overrides are logged to `ai_feedback_logs` to track real-world AI accuracy without compromising operational safety.

### ADR-003: Zero-Data-Loss Graceful Fallback on AI Downtime
* **Context:** If the FastAPI microservice restarts, scales, or times out, student complaints must still be accepted immediately.
* **Decision:** Express.js persists every validated complaint to MongoDB (`status: "SUBMITTED"`) *before* invoking FastAPI. If FastAPI fails or exceeds `2500ms`, Express sets `aiAnalysis.status = "FAILED"` and surfaces the ticket in the Admin Triage Inbox for manual routing.
* **Consequence:** 100% complaint intake availability regardless of AI microservice health.

### ADR-004: Embedded Audit Trail Inside Complaint Documents
* **Context:** Campus governance requires an indisputable record of who changed a ticket's status, reassigned a department, or resolved an issue.
* **Decision:** Store an append-only `auditLogs` array inside each `complaints` document, capturing `action`, `fromStatus`, `toStatus`, `performedBy`, `actorRole`, `note`, and `timestamp`.
* **Consequence:** Single-query retrieval of full ticket history and role-based filtering (hiding internal admin notes from `COMPLAINANT` users while preserving full transparency for `ADMIN`).

---

## 4. Canonical Domain Constants (Do Not Deviate)

To keep frontend dropdowns, Express validators, MongoDB schemas, and FastAPI Pydantic models synchronized, all modules must use these exact enum values:

* **User Roles (`users.role`):**
  * `COMPLAINANT` (Students, Faculty, General Staff)
  * `DEPARTMENT_STAFF` (Technicians & Operational Unit Resolvers)
  * `ADMIN` (Campus Directorate / Dean's Office)
* **Complaint Lifecycle States (`complaints.status`):**
  * `SUBMITTED` $\rightarrow$ `TRIAGED` $\rightarrow$ `ASSIGNED` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `RESOLVED` $\rightarrow$ `CLOSED` (plus `REOPENED` from `RESOLVED`)
* **Priority Levels (`complaints.priority`):**
  * `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
* **Standardized Categories:**
  * `IT & Network`
  * `Infrastructure & Maintenance`
  * `Hostel & Dining`
  * `Sanitation & Housekeeping`
  * `Campus Security`
  * `Academic Administration`
* **AI Analysis States (`complaints.aiAnalysis.status`):**
  * `PENDING`, `COMPLETED`, `FAILED`

---

## 5. Active Constraints & Guardrails for Development
1. **No Hardcoded Mocks in Production Paths:** Every UI list, dashboard metric, and status update must be backed by real MongoDB queries and Express endpoints.
2. **Strict Role Enforcement on Every Route:** Frontend route guards are for UX only; Express middleware must verify JWT role claims and document ownership/department membership on every API call.
3. **Predictable JSON Contracts:** Any change to the FastAPI `/api/v1/analyze` request or response schema must be updated simultaneously in `architecture.md` and the Express AI client adapter.
4. **UI/UX Consistency:** Follow `design.md` tokens (`bg-slate-50` canvas, `blue-900`/`blue-600` civic actions, `violet-600` AI advisory badges, and `JetBrains Mono` for tracking IDs like `CMP-2026-00482`).

---

## 6. Current Documentation Index
* `ResolveAI_PRD.html` — Product Requirements Document (Scope, Personas, FRs, NFRs, Milestones)
* `architecture.md` — System Topology, Microservice JSON Contracts, MongoDB Schemas, State Machine & REST API
* `design.md` — UI/UX Design System, Color Tokens, Typography, Role Layouts & Component Specs
* `memry.md` — Project Memory, Architectural Decision Records & Canonical Constants (This Document)