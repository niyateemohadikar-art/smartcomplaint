# System Architecture & Database Design (`architecture.md`)

**Project:** ResolveAI – Smart Campus Complaint Management System  
**Architecture Style:** Modular Three-Tier Web Application + Decoupled AI Microservice  
**Development Environment:** Google Antigravity  
**Status:** Baseline Technical Specification  

---

## 1. Architectural Overview & Design Philosophy

**ResolveAI** is engineered for real-world campus operations rather than static demonstration. To ensure maintainability, fault tolerance, and independent scalability, the system separates user-facing presentation, transactional business logic, persistent data storage, and machine intelligence into four distinct architectural tiers.

### Core Architectural Principles
1. **Strict Decoupling of Intelligence:** The AI engine runs as an independent Python FastAPI microservice. The core Node.js/Express application communicates with it exclusively over versioned HTTP/JSON contracts, allowing models to be upgraded, tested, or replaced without modifying backend business logic.
2. **Human-in-the-Loop Governance:** AI outputs are persisted strictly as advisory metadata (`aiAnalysis`). The architecture enforces role-based gates so that irreversible state transitions (`Closed`, `Rejected`, department reassignments) require explicit human authorization.
3. **Graceful Degradation (Zero Data Loss):** Complaint submission is decoupled from AI inference availability. If the FastAPI microservice times out or is offline, Express.js persists the complaint with a `PENDING_TRIAGE` flag so campus grievances are never lost.
4. **Deterministic State Management:** Complaint lifecycles are governed by an explicit finite state machine (FSM) validated on the server side, producing an immutable audit trail for every mutation.

---

## 2. High-Level System Topology

```text
+-----------------------------------------------------------------------------------+
|                                CLIENT / PRESENTATION TIER                         |
|                     React.js + Vite + JavaScript + Tailwind CSS                   |
|   [ Student/Staff Portal ]      [ Department Queue ]      [ Admin Console ]       |
+-----------------------------------------+-----------------------------------------+
                                          | HTTPS / REST (JSON + JWT Bearer)
                                          v
+-----------------------------------------------------------------------------------+
|                              APPLICATION / API GATEWAY TIER                       |
|                                  Node.js + Express.js                             |
|  +-----------------------+  +------------------------+  +----------------------+  |
|  | Auth & RBAC Middleware|  | Complaint Lifecycle FSM|  | Analytics Aggregator |  |
|  +-----------------------+  +------------------------+  +----------------------+  |
+-------------------+---------------------------------------------+-----------------+
                    | Mongoose ODM (TCP/TLS)                      | Internal HTTP/JSON
                    v                                             | (Timeout: 2500ms)
+---------------------------------------+                         v
|               DATA TIER               |       +-----------------------------------+
|                MongoDB                |       |         INTELLIGENCE TIER         |
|  - users                              |       |          Python + FastAPI         |
|  - complaints (embedded audit logs)   |       |  - /api/v1/analyze                |
|  - departments                        |       |  - Category Classifier            |
|  - ai_feedback_logs                   |       |  - Priority Scorer                |
+---------------------------------------+       |  - Department Recommender         |
                                                +-----------------------------------+
```

---

## 3. Technology Stack Breakdown

| Tier | Technologies | Primary Responsibilities |
| :--- | :--- | :--- |
| **Presentation Tier** | React.js, Vite, JavaScript (ES6+), Tailwind CSS | Single-Page Application (SPA), role-aware routing, form validation, status timeline rendering, and administrative analytics dashboards. |
| **Application Tier** | Node.js, Express.js | REST API orchestration, JWT authentication, Role-Based Access Control (RBAC), finite state machine enforcement, and resilient HTTP client calls to FastAPI. |
| **Data Tier** | MongoDB | Document persistence for user accounts, complaint records, embedded audit histories, department definitions, and AI override logs. |
| **Intelligence Tier** | Python 3.11+, FastAPI, Pydantic, Uvicorn | Stateless NLP/ML inference service providing complaint categorization, urgency/priority estimation, confidence scoring, and department routing recommendations. |

---

## 4. Microservice Interface Contract (Express $\leftrightarrow$ FastAPI)

To guarantee modularity and replaceability, the FastAPI microservice exposes a strictly typed REST interface validated via Pydantic schemas.

### 4.1 Health Check Endpoint
* **Endpoint:** `GET /health`
* **Purpose:** Allows Express.js and deployment orchestrators to monitor AI service readiness.
* **Response (`200 OK`):**
  ```json
  {
    "status": "healthy",
    "service": "resolveai-triage-engine",
    "model_version": "v1.0.0",
    "timestamp": "2026-12-08T15:19:00Z"
  }
  ```

### 4.2 Complaint Triage Endpoint
* **Endpoint:** `POST /api/v1/analyze`
* **Timeout Policy:** Express enforces a hard `2500ms` timeout. On timeout or `5xx` error, Express marks `aiAnalysis.status = "FAILED"` and queues the ticket for manual admin triage.
* **Request Payload:**
  ```json
  {
    "complaintId": "CMP-2026-00482",
    "title": "Exposed electrical wiring near Block C stairwell",
    "description": "Sparking wire hanging from the ceiling junction box on the 2nd floor landing near Room 204.",
    "campusZone": "Academic Block C",
    "submittedByRole": "STUDENT"
  }
  ```
* **Response Payload (`200 OK`):**
  ```json
  {
    "complaintId": "CMP-2026-00482",
    "classification": {
      "category": "Infrastructure & Maintenance",
      "subCategory": "Electrical Hazard",
      "confidence": 0.96
    },
    "priorityEstimation": {
      "level": "CRITICAL",
      "score": 0.94,
      "rationale": "Detected active electrical safety hazard ('sparking wire', 'exposed wiring') in a high-traffic student zone."
    },
    "routingRecommendation": {
      "departmentCode": "DEPT_ELEC_MAINT",
      "departmentName": "Electrical & Civil Works",
      "confidence": 0.92
    },
    "requiresManualReview": false,
    "modelVersion": "v1.0.0"
  }
  ```

---

## 5. Database Design (MongoDB Schemas)

MongoDB is structured around four primary collections. Embedding `auditLogs` and `aiAnalysis` directly inside the `complaints` document guarantees atomic reads and writes during status transitions.

### 5.1 `users` Collection
Stores authentication credentials and role assignments.

```javascript
{
  _id: ObjectId("..."),
  campusId: "STU2024089",               // Unique institutional ID (Indexed, Unique)
  fullName: "Aarav Sharma",
  email: "aarav.sharma@campus.edu",     // Indexed, Unique
  passwordHash: "$2b$12$...",           // bcrypt hashed
  role: "COMPLAINANT",                  // Enum: ["COMPLAINANT", "DEPARTMENT_STAFF", "ADMIN"]
  departmentId: null,                   // ObjectId ref to 'departments' (Required if DEPARTMENT_STAFF)
  isActive: true,
  createdAt: ISODate("2026-08-15T09:00:00Z"),
  updatedAt: ISODate("2026-08-15T09:00:00Z")
}
```

### 5.2 `departments` Collection
Defines campus operational units responsible for resolving complaints.

```javascript
{
  _id: ObjectId("..."),
  code: "DEPT_ELEC_MAINT",              // Unique machine-readable code (Indexed, Unique)
  name: "Electrical & Civil Works",
  description: "Handles power outages, wiring hazards, lighting, and structural repairs.",
  slaHours: {
    CRITICAL: 4,
    HIGH: 24,
    MEDIUM: 72,
    LOW: 168
  },
  isActive: true
}
```

### 5.3 `complaints` Collection
Core transactional entity capturing grievance details, advisory AI metadata, current assignment, and immutable history.

```javascript
{
  _id: ObjectId("..."),
  trackingCode: "CMP-2026-00482",       // Human-readable unique ID (Indexed, Unique)
  title: "Exposed electrical wiring near Block C stairwell",
  description: "Sparking wire hanging from the ceiling junction box on the 2nd floor landing.",
  campusZone: "Academic Block C",
  attachments: [
    {
      fileName: "block_c_wire.jpg",
      fileUrl: "/uploads/2026/12/block_c_wire.jpg",
      mimeType: "image/jpeg"
    }
  ],
  submittedBy: ObjectId("..."),         // Ref: users._id (Indexed)
  
  // Operational State (Human-Controlled)
  status: "ASSIGNED",                   // Enum: ["SUBMITTED", "TRIAGED", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED"]
  category: "Infrastructure & Maintenance",
  priority: "CRITICAL",                 // Enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
  assignedDepartment: ObjectId("..."),  // Ref: departments._id (Indexed)
  assignedStaff: ObjectId("..."),       // Optional Ref: users._id

  // Advisory AI Metadata (Read-Only after inference)
  aiAnalysis: {
    status: "COMPLETED",                // Enum: ["PENDING", "COMPLETED", "FAILED"]
    suggestedCategory: "Infrastructure & Maintenance",
    suggestedPriority: "CRITICAL",
    suggestedDepartmentCode: "DEPT_ELEC_MAINT",
    confidenceScore: 0.94,
    rationale: "Detected active electrical safety hazard in a high-traffic zone.",
    modelVersion: "v1.0.0",
    analyzedAt: ISODate("2026-12-08T15:19:02Z"),
    wasOverriddenByHuman: false
  },

  // Resolution & Audit Trail
  resolutionSummary: null,
  auditLogs: [
    {
      action: "COMPLAINT_CREATED",
      fromStatus: null,
      toStatus: "SUBMITTED",
      performedBy: ObjectId("..."),
      actorRole: "COMPLAINANT",
      note: "Initial submission via student portal.",
      timestamp: ISODate("2026-12-08T15:19:00Z")
    },
    {
      action: "AI_TRIAGE_COMPLETED",
      fromStatus: "SUBMITTED",
      toStatus: "TRIAGED",
      performedBy: null,
      actorRole: "SYSTEM_AI",
      note: "AI recommended Electrical & Civil Works (CRITICAL, 0.94 confidence).",
      timestamp: ISODate("2026-12-08T15:19:02Z")
    },
    {
      action: "DEPARTMENT_ASSIGNED",
      fromStatus: "TRIAGED",
      toStatus: "ASSIGNED",
      performedBy: ObjectId("..."),
      actorRole: "ADMIN",
      note: "Verified hazard and dispatched Electrical & Civil Works team.",
      timestamp: ISODate("2026-12-08T15:24:10Z")
    }
  ],
  createdAt: ISODate("2026-12-08T15:19:00Z"),
  updatedAt: ISODate("2026-12-08T15:24:10Z")
}
```

### 5.4 `ai_feedback_logs` Collection
Captures human overrides of AI recommendations to measure model accuracy and support offline retraining.

```javascript
{
  _id: ObjectId("..."),
  complaintId: ObjectId("..."),
  aiSuggestedCategory: "Sanitation",
  humanSelectedCategory: "Infrastructure & Maintenance",
  aiSuggestedPriority: "LOW",
  humanSelectedPriority: "HIGH",
  aiSuggestedDepartment: "DEPT_SANITATION",
  humanSelectedDepartment: "DEPT_PLUMBING",
  overriddenBy: ObjectId("..."),        // Ref: users._id (ADMIN)
  reason: "Burst pipe causing flooding is an urgent plumbing issue, not routine cleaning.",
  createdAt: ISODate("2026-12-08T16:00:00Z")
}
```

### 5.5 Recommended Database Indexes
* `users`: `{ email: 1 }` (unique), `{ campusId: 1 }` (unique)
* `complaints`: `{ trackingCode: 1 }` (unique), `{ submittedBy: 1, createdAt: -1 }`, `{ assignedDepartment: 1, status: 1, priority: -1 }`, `{ status: 1, createdAt: -1 }`
* `ai_feedback_logs`: `{ complaintId: 1 }`, `{ createdAt: -1 }`

---

## 6. Complaint Lifecycle State Machine

Every complaint follows a strict state transition matrix enforced by the Express.js service layer:

```text
  [ SUBMITTED ]
        |
        +---> (AI Success) ---> [ TRIAGED ] ---+
        |                                      |
        +---> (AI Timeout) --------------------+---> (Admin Assigns) ---> [ ASSIGNED ]
                                                                               |
                                                                               v
  [ CLOSED ] <--- (Admin Verifies) <--- [ RESOLVED ] <--- (Staff Fixes) --- [ IN_PROGRESS ]
      ^                                      |
      |                                      +---> (Complainant Disputes) ---> [ REOPENED ]
      |                                                                             |
      +-----------------------------------------------------------------------------+
                                  (Re-assigned & Resolved)
```

### Role-Based Transition Permissions
* **`SUBMITTED` $\rightarrow$ `TRIAGED`**: Automated system transition upon receiving valid FastAPI JSON response.
* **`SUBMITTED` / `TRIAGED` $\rightarrow$ `ASSIGNED`**: Exclusively `ADMIN` role (confirms or overrides AI department/priority).
* **`ASSIGNED` $\rightarrow$ `IN_PROGRESS`**: `DEPARTMENT_STAFF` belonging to `assignedDepartment` or `ADMIN`.
* **`IN_PROGRESS` $\rightarrow$ `RESOLVED`**: `DEPARTMENT_STAFF` belonging to `assignedDepartment` (requires mandatory `resolutionSummary`).
* **`RESOLVED` $\rightarrow$ `CLOSED`**: Exclusively `ADMIN` (or automated closure after a configurable complainant confirmation window).
* **`RESOLVED` $\rightarrow$ `REOPENED`**: `COMPLAINANT` who created the ticket (requires mandatory dispute reason) or `ADMIN`.

---

## 7. Core REST API Endpoints (Express.js)

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new campus complainant account. |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue signed JWT token. |
| `POST` | `/api/complaints` | `COMPLAINANT` | Create complaint, persist to MongoDB, and trigger async/bounded FastAPI triage. |
| `GET` | `/api/complaints` | Authenticated | List complaints scoped by role (own tickets for Complainants, dept queue for Staff, all for Admin). |
| `GET` | `/api/complaints/:id` | Authenticated | Retrieve full complaint details and role-filtered audit timeline. |
| `PATCH` | `/api/complaints/:id/triage` | `ADMIN` | Confirm or override AI category, priority, and assign target department. |
| `PATCH` | `/api/complaints/:id/status` | `DEPARTMENT_STAFF`, `ADMIN` | Advance operational status (`IN_PROGRESS`, `RESOLVED`, `CLOSED`) with audit notes. |
| `POST` | `/api/complaints/:id/reopen` | `COMPLAINANT`, `ADMIN` | Reopen a resolved complaint if the underlying issue persists. |
| `GET` | `/api/analytics/overview` | `ADMIN` | Aggregated metrics: open volume by category, SLA compliance, department turnaround, and AI accuracy. |

---

## 8. Security, Resilience & Deployment Architecture

### 8.1 Security Controls
* **Authentication & Authorization:** Stateless JWT tokens (`Authorization: Bearer <token>`) verified via Express middleware. Every protected controller enforces ownership or departmental membership checks before mutating documents.
* **Input Sanitization & Validation:** All incoming JSON payloads in Express (via `express-validator` / `Zod`) and FastAPI (via `Pydantic`) are strictly validated to prevent NoSQL injection (`$where`, `$gt` operator injection) and oversized payload attacks.
* **File Upload Hardening:** Uploaded evidence images are restricted by MIME type (`image/jpeg`, `image/png`, `image/webp`) and file size ($\le 5\text{ MB}$), stored with randomized filenames outside executable directories.

### 8.2 Resilience & Failure Handling
* **Circuit-Breaker / Timeout Pattern:** Express calls FastAPI using an `AbortController` with a `2500ms` timeout. If FastAPI is unreachable, the complaint remains safely stored in MongoDB with `status: "SUBMITTED"` and `aiAnalysis.status: "FAILED"`. Administrators can filter for untriaged tickets and trigger a manual re-triage (`POST /api/complaints/:id/retry-ai`) once the microservice recovers.
* **Independent Containerization:** Each tier runs as an isolated service (e.g., via Docker Compose in production/staging):
  * `resolveai-frontend` (Nginx serving Vite static bundle)
  * `resolveai-backend` (Node.js/Express API)
  * `resolveai-ai-service` (Python FastAPI + Uvicorn workers)
  * `resolveai-mongodb` (MongoDB with persistent volume)