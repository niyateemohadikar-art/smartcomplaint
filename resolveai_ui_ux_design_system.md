# UI/UX Design System (`design.md`)

**Project:** ResolveAI – Smart Campus Complaint Management System  
**Frontend Stack:** React.js + Vite + JavaScript (ES6+) + Tailwind CSS  
**Design Philosophy:** Civic Clarity, Operational Precision & Transparent AI Assistance  
**Status:** Baseline Design Specification  

---

## 1. Visual Identity & UX Principles

**ResolveAI** serves three distinct campus groups—students/staff submitting urgent grievances, departmental technicians resolving field tickets, and administrators governing campus-wide operations. The interface is designed around four core principles:

1. **Calm Civic Authority:** A clean, high-contrast slate-and-indigo palette reduces cognitive fatigue during high-volume triage while conveying institutional reliability.
2. **Transparent AI Decision Support:** AI recommendations (category, priority, suggested department) are visually distinct from human-confirmed assignments using subtle AI indicator badges and confidence scores, reinforcing the *human-in-the-loop* governance model.
3. **Progressive Disclosure:** Complainants experience a frictionless, focused 3-step submission flow, whereas Administrators and Department Staff get dense, scannable data tables with slide-over inspection drawers.
4. **Mobile-First Field Readiness:** Both students reporting issues on the move and maintenance technicians updating tickets from campus buildings interact via responsive, touch-friendly layouts.

---

## 2. Color System & Semantic Tokens

All colors are mapped directly to Tailwind CSS utility classes to ensure strict consistency across components.

### 2.1 Brand & Surface Palette

| Token Role | Hex Code | Tailwind Class | Usage |
| :--- | :--- | :--- | :--- |
| **Primary Brand** | `#1E3A8A` | `bg-blue-900` / `text-blue-900` | Primary navigation headers, active states, primary CTAs. |
| **Primary Accent** | `#2563EB` | `bg-blue-600` / `hover:bg-blue-700` | Interactive buttons, focus rings, active tab indicators. |
| **AI Intelligence Accent** | `#7C3AED` | `bg-violet-600` / `text-violet-700` | AI triage badges, confidence indicators, AI rationale callouts. |
| **Canvas Background** | `#F8FAFC` | `bg-slate-50` | Main application viewport background. |
| **Elevated Surface** | `#FFFFFF` | `bg-white` | Cards, data tables, modal dialogs, side drawers. |
| **Border & Divider** | `#E2E8F0` | `border-slate-200` | Card outlines, table row dividers, input borders. |
| **Primary Text** | `#0F172A` | `text-slate-900` | Headings, complaint titles, primary table cells. |
| **Secondary Text** | `#475569` | `text-slate-600` | Metadata, timestamps, form helper text. |

### 2.2 Complaint Lifecycle Status Badges

Every status pill uses a soft tinted background (`-50` or `-100`), a crisp 1px border (`-200`), and high-contrast text (`-800`) to meet WCAG AA contrast ratios.

* **`SUBMITTED`**: `bg-slate-100 text-slate-800 border-slate-300` — Neutral pending state.
* **`TRIAGED`**: `bg-violet-50 text-violet-800 border-violet-200` — Analyzed by AI, awaiting admin assignment.
* **`ASSIGNED`**: `bg-blue-50 text-blue-800 border-blue-200` — Dispatched to target department.
* **`IN_PROGRESS`**: `bg-amber-50 text-amber-800 border-amber-200` — Active technician work underway.
* **`RESOLVED`**: `bg-emerald-50 text-emerald-800 border-emerald-200` — Fix documented, awaiting closure verification.
* **`CLOSED`**: `bg-teal-50 text-teal-900 border-teal-200` — Verified and archived.
* **`REOPENED`**: `bg-rose-50 text-rose-800 border-rose-200` — Disputed by complainant, returned to queue.

### 2.3 Priority Severity Indicators

* **`CRITICAL`**: `bg-red-100 text-red-900 border-red-300` (with pulsing dot indicator for unresolved items).
* **`HIGH`**: `bg-orange-100 text-orange-900 border-orange-300`
* **`MEDIUM`**: `bg-sky-100 text-sky-900 border-sky-300`
* **`LOW`**: `bg-slate-100 text-slate-700 border-slate-200`

---

## 3. Typography & Hierarchy

* **Primary UI Font:** `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
* **Monospace Font (IDs & Codes):** `'JetBrains Mono', 'Fira Code', monospace` (used strictly for complaint tracking codes like `CMP-2026-00482`, department codes, and AI confidence percentages).

| Element | Size / Line Height | Weight | Tailwind Classes |
| :--- | :--- | :--- | :--- |
| **Page Title (H1)** | `24px / 32px` | `700 (Bold)` | `text-2xl font-bold tracking-tight text-slate-900` |
| **Section Heading (H2)** | `18px / 28px` | `600 (SemiBold)` | `text-lg font-semibold text-slate-900` |
| **Card / Drawer Header (H3)** | `16px / 24px` | `600 (SemiBold)` | `text-base font-semibold text-slate-800` |
| **Body Copy** | `14px / 22px` | `400 (Regular)` | `text-sm text-slate-700 leading-relaxed` |
| **Table Header / Label** | `12px / 16px` | `600 (SemiBold)` | `text-xs font-semibold uppercase tracking-wider text-slate-500` |
| **Tracking Code / Badge** | `12px / 16px` | `500 (Medium)` | `font-mono text-xs font-medium` |

---

## 4. Navigation Architecture & Role Layouts

ResolveAI adapts its navigation shell dynamically based on the authenticated user's JWT role (`COMPLAINANT`, `DEPARTMENT_STAFF`, `ADMIN`).

### 4.1 Complainant Portal Layout (Top Navigation Shell)
Designed for clarity and speed without overwhelming students or faculty with operational clutter.
* **Top Header Bar (`64px` height):** ResolveAI Brand Logo (left), primary links (`My Complaints`, `Submit New Grievance`), and User Profile / Logout menu (right).
* **Primary View:** Summary stat strip (`Active Tickets`, `Resolved Tickets`) followed by a responsive card/list view of personal submissions with one-click access to the chronological status timeline.

### 4.2 Department Staff & Admin Console Layout (Sidebar + Workspace Shell)
Designed for high-throughput triage, filtering, and departmental execution.
* **Left Collapsible Sidebar (`256px` desktop / slide-over drawer mobile):**
  * **Department Staff Menu:** `Assigned Queue`, `In Progress`, `Resolved History`.
  * **Admin Console Menu:** `Triage Inbox` (with unreviewed badge count), `All Campus Complaints`, `Campus Analytics`, `Departments & SLAs`, `AI Accuracy Audit`.
* **Top Utility Bar (`64px` height):** Global search by tracking ID (`CMP-...`) or keyword, campus zone quick-filter, and user role badge.
* **Master-Detail Split / Slide-Over Drawer:** Clicking any complaint row opens a `520px` right-hand detail drawer so staff/admins never lose their scroll position or filter context in the main table.

---

## 5. Core UI Components & Interaction Patterns

### 5.1 AI Triage Advisory Card (Admin & Staff View)
Rendered inside the complaint detail drawer to clearly distinguish AI suggestions from verified human decisions:
* **Visual Container:** `bg-violet-50/70 border border-violet-200 rounded-lg p-4`
* **Header:** Sparkle/AI icon + `"AI Triage Recommendation"` + Model Version badge (`v1.0.0`) + Confidence Pill (e.g., `94% Confidence`).
* **Content:** Displays `Suggested Category`, `Estimated Priority`, `Recommended Department`, and the 1-sentence `Rationale` returned by FastAPI.
* **Action Controls (Admin Only):**
  * Primary button: **`Accept & Assign`** (`bg-blue-600 text-white`) — confirms AI suggestions in one click.
  * Secondary button: **`Override & Reassign`** (`bg-white border-slate-300 text-slate-700`) — opens inline dropdowns to modify category, priority, or department and logs the override reason to `ai_feedback_logs`.

### 5.2 Chronological Audit Timeline Component
Displays the lifecycle progression of a complaint vertically:
* **Node Styling:** Completed steps show a solid `blue-600` circle with a checkmark; the current active step shows a ringed `blue-600` pulse indicator; future steps show a muted `slate-300` ring.
* **Role Filtering:** When viewed by a `COMPLAINANT`, internal administrative deliberation notes are automatically omitted while status transitions, timestamps, target department names, and final resolution summaries remain visible.

### 5.3 Graceful AI Fallback Banner
When FastAPI is unreachable (`aiAnalysis.status === "FAILED"`):
* Displays a non-alarming amber notice in the Admin detail drawer: *"Automated AI triage was unavailable at submission. Please review and assign manually,"* paired with a **`Retry AI Analysis`** button.

---

## 6. Accessibility & Responsive Standards

* **Keyboard Navigation:** All modal dialogs, slide-over drawers, dropdown menus, and form controls support full `Tab` traversal and `Esc` dismissal with visible `focus-visible:ring-2 focus-visible:ring-blue-600` outlines.
* **Color Independence:** Status and priority indicators never rely solely on color—every badge pairs distinct background contrast with explicit text labels and iconography.
* **Responsive Breakpoints:** Built using standard Tailwind breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`). Data tables automatically collapse secondary metadata columns below `md` viewports while preserving Tracking ID, Title, Priority, and Status.