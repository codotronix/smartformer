# SmartFormer — Architecture & Product Specification

> **Document Purpose**: This document serves as the single source of truth for **SmartFormer**, combining Product Requirements (PRD), Software Design (SDD), and Architecture Decision Records (ADRs). Any engineer or AI agent working on this repository should read this alongside [execution-plan.md](./execution-plan.md) before writing code.

---

## 1. Product Overview (PRD)

**SmartFormer** is an AI-assisted form and approval-workflow builder. Users describe the form they need in plain English to an AI assistant (**Smarty**), see a live interactive form preview side-by-side, refine fields and validations conversationally, optionally attach a conditional multi-step approval workflow, and publish the form as public or private.

### 1.1 Target User Roles & Capabilities

A single authenticated user can act as a **Form Creator**, **Form Filler**, and **Approver**:

| Navigation Section           | Purpose                                                                                                                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Create Form and Workflow** | Split-pane builder: Smarty AI chat on the left, live interactive Form Preview / Workflow Visualizer on the right. Supports `Save Draft`, `Create Workflow`, `Publish (Public/Private)`, and `Undo` on AI edits. |
| **Public Forms**             | Searchable catalog of all `published` forms with `privacy = 'public'`. Anyone logged in (and optionally via direct share link) can fill and submit.                                                             |
| **Private Forms**            | `published` forms with `privacy = 'private'` where the current user's email is in `allowedUsers`.                                                                                                               |
| **My Forms**                 | Forms created by the current user (`draft` and `published`). Shows response counts, quick publish/edit actions, and a **Submissions** view to inspect responses.                                                |
| **Pending Actions**          | Submissions currently paused at a workflow step assigned to the current user (`approverEmail === currentUser.email`). Shows submitted field values + **Approve / Reject** actions with comments.                |
| **Workflow Status**          | Submissions submitted _by_ the current user, showing a visual step-by-step approval pipeline and current status (`in_review`, `approved`, `rejected`).                                                          |

### 1.2 Core User Flows

1. **Conversational Form Creation**:
   - User opens _Create Form and Workflow_. Smarty greets them and asks what form they want to build.
   - User describes the form in plain English (e.g., _"School admission application for ABC International, public form"_).
   - Smarty asks at most 1–2 brief clarifying questions _only if genuinely ambiguous_, otherwise immediately generates an initial `SmartForm` JSON via structured output and briefly summarizes the fields + validations created.
   - User interacts with the live preview and requests edits in chat (e.g., _"Split Name into First Name and Last Name"_). Smarty returns an updated `SmartForm` JSON; the frontend pushes the previous state onto an undo stack and re-renders.
2. **Workflow Creation (Optional)**:
   - User clicks **Create Workflow** (or **Publish without Workflow**).
   - Smarty asks who needs to approve submissions and under what conditions (e.g., _"Principal approves if parent salary > 100,000 and DOB between 2022 and 2026"_).
   - Smarty outputs structured `SmartWorkflowStep[]` rules; the right pane renders a visual workflow diagram.
3. **Publishing & Access Control**:
   - User chooses `public` or `private`. If `private`, user enters a list of allowed user emails.
   - At any point before or after workflow creation, user can click **Save Draft** (`status: 'draft'`).
4. **Submission & Approval Execution**:
   - A filler opens a form from _Public Forms_ or _Private Forms_, completes all pages (validated client-side and server-side), and submits.
   - Backend evaluates `workflow` steps in order: only steps whose `conditions` evaluate to `true` for the submitted data become active.
   - If no steps apply, the submission is immediately `approved` (`auto_approved`).
   - Otherwise, it enters `in_review` at the first active step and appears in that approver's **Pending Actions**.
   - Approver approves (advancing to the next active step, or marking `approved` if final) or rejects (marking `rejected` immediately).

### 1.3 User Journey Flow

```mermaid
flowchart TD
    Auth["Login / Signup (JWT)"] --> Home["Home Landing Page"]

    Home -->|"Creator"| Create["Create Form & Workflow"]
    Create --> ChatForm["Chat with Smarty (Form Mode + Undo/Redo)"]
    ChatForm -->|"Optional"| ChatWF["Create Workflow (Approver Emails + Conditions)"]
    ChatForm --> SavePub["Save Draft or Publish (Public / Private)"]
    ChatWF --> SavePub
    SavePub --> MyForms["My Forms (View Responses & Timeline)"]

    Home -->|"Filler"| Catalog["Public Forms or Private Forms"]
    Catalog --> Fill["Fill Multi-Page Form (Inline Validation)"]
    Fill --> Submit["Submit Form (Server Validation + Workflow Eval)"]
    Submit --> Status["Workflow Status (Submission #N Timeline)"]

    Home -->|"Approver"| Pending["Pending Actions Inbox"]
    Pending --> Review["Review Answers + Add Comment"]
    Review -->|"Approve"| NextOrDone["Advance to Next Step or Mark Approved"]
    Review -->|"Reject"| Rejected["Mark Rejected"]
```

---

## 2. Tech Stack

| Layer          | Choice                                   | Notes                                                                                                |
| -------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Frontend**   | React + TypeScript + Vite + Tailwind CSS | SPA under `frontend/`. Clean, responsive UI with Lucide icons.                                       |
| **Backend**    | Python + FastAPI                         | REST API under `backend/`. Pydantic v2 for schema validation.                                        |
| **Database**   | SQLite                                   | File-based (`smartformer.db`) via SQLAlchemy or `sqlite3`/SQLModel for zero-setup local persistence. |
| **AI / Agent** | LangChain / LangGraph + OpenRouter API   | OpenAI-compatible `ChatOpenAI` pointed at `https://openrouter.ai/api/v1` using `OPENROUTER_API_KEY`. |
| **Auth**       | Email + Password + JWT (Bearer token)    | Passwords hashed with `bcrypt` / `passlib`. Seeded demo accounts for instant multi-user testing.     |

### 2.1 System Architecture

```mermaid
flowchart LR
    User["Browser / React 19 SPA"] -->|"JWT Bearer + JSON (/api/*)"| API["FastAPI Backend"]

    subgraph Frontend["Frontend (Vite + TypeScript + Tailwind)"]
        Builder["BuilderWorkspace + Smarty Chat"]
        Renderer["FormRenderer + Client Validation"]
        Inbox["Pending Actions + Accordion Timeline"]
    end

    User --- Frontend

    subgraph Backend["Backend (FastAPI + Python 3.12)"]
        Auth["Auth Router (JWT + bcrypt)"]
        FormsAPI["Forms & Submissions Routers"]
        Validator["Server Validator (validator.py)"]
        Engine["Workflow Engine (workflow_engine.py)"]
        Agent["Smarty Agent (LangGraph)"]
        API --- Auth
        API --- FormsAPI
        FormsAPI --> Validator
        FormsAPI --> Engine
        API --- Agent
    end

    Auth --> DB[("SQLite (smartformer.db)")]
    FormsAPI --> DB
    Agent -->|"Structured Output"| OpenRouter["OpenRouter LLM API"]
    Agent -.->|"Traces"| LangSmith["LangSmith Observability"]
```

### 2.2 Submission & Approval Lifecycle

```mermaid
flowchart LR
    Submit(["Submit Form"]) --> Eval{"Evaluate Workflow"}
    Eval -->|"No steps match"| Approved(["Approved"])
    Eval -->|"First step active"| InReview(["In Review"])
    InReview -->|"Approved (next step)"| InReview
    InReview -->|"Final step approved"| Approved
    InReview -->|"Step rejected"| Rejected(["Rejected"])
```

---

## 3. Unified Data Schema (Frontend TypeScript & Backend Pydantic)

Both `frontend/src/types/form.ts` and `backend/app/schemas/form.py` must stay strictly aligned.

### 3.1 Form & Workflow Schema

```typescript
export type FieldInputType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "date"
  | "tel"
  | "select"
  | "radio"
  | "checkbox";

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldValidation {
  required?: boolean;
  min?: number; // numeric min (or min date YYYY-MM-DD as string if needed, see below)
  max?: number;
  minDate?: string; // ISO YYYY-MM-DD
  maxDate?: string; // ISO YYYY-MM-DD
  minLength?: number;
  maxLength?: number;
  pattern?: string; // regex string generated by Smarty
  errorMessage?: string;
}

export interface SmartFormField {
  id: string; // stable snake_case or camelCase identifier, unique within form
  label: string;
  input: FieldInputType;
  placeholder?: string;
  helpText?: string;
  options?: FieldOption[]; // required for select, radio, checkbox (multi-select)
  validation: FieldValidation;
}

export interface SmartFormPage {
  id: string;
  name: string; // short tab/step name
  title: string;
  subtitle?: string;
  fields: SmartFormField[];
}

export type ConditionOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "contains"
  | "in";

export interface WorkflowCondition {
  fieldId: string;
  operator: ConditionOperator;
  value: string | number | boolean | string[];
}

export interface SmartWorkflowStep {
  id: string;
  name: string; // e.g. "Principal Review"
  approverEmail: string; // email of an app user
  conditionLogic: "AND" | "OR";
  conditions: WorkflowCondition[]; // empty array = step always applies
}

export interface SmartForm {
  id: string;
  title: string;
  description?: string;
  pages: SmartFormPage[];
  workflow: SmartWorkflowStep[];
  status: "draft" | "published";
  privacy: "public" | "private";
  allowedUsers: string[]; // emails for private forms; [] for public
  createdBy?: string; // user email
  createdAt?: string;
  updatedAt?: string;
}
```

### 3.2 Submission & Audit Trail Schema

```typescript
export type SubmissionStatus = "in_review" | "approved" | "rejected";

export interface WorkflowStepRecord {
  stepId: string;
  stepName: string;
  approverEmail: string;
  decision: "pending" | "approved" | "rejected" | "skipped";
  comment?: string;
  decidedAt?: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string; // user email
  submittedAt: string;
  data: Record<string, unknown>; // keyed by SmartFormField.id
  status: SubmissionStatus;
  currentStepIndex: number | null; // index in active steps, null when completed
  history: WorkflowStepRecord[];
}
```

---

## 4. Database Design (SQLite)

Tables in `smartformer.db`:

1. **`users`**
   - `id` (TEXT PK / UUID)
   - `email` (TEXT UNIQUE NOT NULL)
   - `name` (TEXT NOT NULL)
   - `password_hash` (TEXT NOT NULL)
   - `role_label` (TEXT, optional display label like `"Principal"`, `"Parent"`)
   - `created_at` (DATETIME)

2. **`forms`**
   - `id` (TEXT PK / UUID)
   - `title` (TEXT NOT NULL)
   - `description` (TEXT)
   - `schema_json` (TEXT NOT NULL — serialized `pages` and `workflow`)
   - `status` (TEXT NOT NULL: `'draft' | 'published'`)
   - `privacy` (TEXT NOT NULL: `'public' | 'private'`)
   - `allowed_users_json` (TEXT NOT NULL — JSON array of emails)
   - `created_by` (TEXT NOT NULL — user email)
   - `created_at` (DATETIME)
   - `updated_at` (DATETIME)

3. **`submissions`**
   - `id` (TEXT PK / UUID)
   - `form_id` (TEXT FK -> `forms.id`)
   - `submitted_by` (TEXT NOT NULL — user email)
   - `data_json` (TEXT NOT NULL — JSON map of `fieldId -> value`)
   - `status` (TEXT NOT NULL: `'in_review' | 'approved' | 'rejected'`)
   - `current_step_index` (INTEGER NULL)
   - `history_json` (TEXT NOT NULL — JSON array of `WorkflowStepRecord`)
   - `submitted_at` (DATETIME)
   - `updated_at` (DATETIME)

4. **`chat_sessions`** (optional for MVP, or stored per draft form)
   - `id` (TEXT PK)
   - `form_id` (TEXT NULL)
   - `user_email` (TEXT NOT NULL)
   - `messages_json` (TEXT NOT NULL)
   - `updated_at` (DATETIME)

```mermaid
erDiagram
    USERS ||--o{ FORMS : creates
    USERS ||--o{ SUBMISSIONS : submits
    FORMS ||--o{ SUBMISSIONS : receives

    USERS {
        string id PK
        string email UK
        string name
        string password_hash
        string role_label
    }
    FORMS {
        string id PK
        string title
        string schema_json
        string status
        string privacy
        string allowed_users_json
        string created_by FK
    }
    SUBMISSIONS {
        string id PK
        string form_id FK
        string submitted_by FK
        string data_json
        string status
        int current_step_index
        string history_json
    }
```

---

## 5. API Contract (FastAPI)

Base prefix: `/api`

### Auth

- `POST /api/auth/register` — `{ email, name, password }` -> `{ access_token, user }`
- `POST /api/auth/login` — `{ email, password }` -> `{ access_token, user }`
- `GET /api/auth/me` — returns current authenticated user
- `GET /api/auth/demo-users` — returns list of seeded demo accounts (emails + names + roles, no passwords) for quick demo switcher in UI

### Forms

- `GET /api/forms?scope=public|private|mine&q=...` — filtered list of forms visible to the user
- `GET /api/forms/{form_id}` — fetch single form (enforces creator/public/allowedUsers access)
- `POST /api/forms` — create draft or published form
- `PUT /api/forms/{form_id}` — update form (`pages`, `workflow`, `status`, `privacy`, `allowedUsers`) — creator only
- `DELETE /api/forms/{form_id}` — delete draft/form — creator only

### Submissions & Workflows

- `POST /api/forms/{form_id}/submit` — validates payload against `SmartForm` rules, evaluates `workflow` conditions, creates submission
- `GET /api/forms/{form_id}/submissions` — list submissions for a form (creator only)
- `GET /api/submissions/pending` — submissions in `in_review` where the current active step's `approverEmail == current_user.email`
- `GET /api/submissions/mine` — submissions created by `current_user.email` (for _Workflow Status_)
- `POST /api/submissions/{submission_id}/action` — `{ decision: 'approved' | 'rejected', comment?: string }` (only valid if current user is the active step's approver)

### Smarty AI Agent

- `POST /api/ai/chat` — `{ mode: 'form' | 'workflow', message: string, history: ChatMessage[], currentForm?: SmartForm }`
  - Returns `{ reply: string, updatedForm?: SmartForm, updatedWorkflow?: SmartWorkflowStep[] }`

---

## 6. AI Agent Design (Smarty)

- **Framework**: LangGraph / LangChain using `ChatOpenAI` configured for OpenRouter (`base_url="https://openrouter.ai/api/v1"`).
- **Structured Output**:
  - In `form` mode, Smarty uses `.with_structured_output(SmartyFormResponse)` returning:
    - `reply`: concise plain-English explanation (2–4 sentences max, listing key validations added).
    - `needs_clarification`: boolean (only ask if critical info is missing; max 1–2 turns).
    - `form`: optional `SmartForm` (pages + fields + validations).
  - In `workflow` mode, Smarty receives the existing `SmartForm` (so it knows exact `fieldId`s and field types!) and uses `.with_structured_output(SmartyWorkflowResponse)` returning:
    - `reply`: concise summary of the approval steps and conditions.
    - `workflow`: list of `SmartWorkflowStep`.
- **Guardrails**:
  - Smarty must generate valid regexes (verified in Python via `re.compile` before returning to frontend).
  - Smarty must only reference `fieldId`s that actually exist in the current `SmartForm`.

### 6.1 Agentic Flow (LangGraph StateGraph)

```mermaid
flowchart LR
    Req["POST /api/ai/chat (mode, message, history, currentForm)"] --> Router{"_route_mode"}

    Router -->|"mode == 'form'"| FormNode["form_node (System Prompt + Current Form JSON)"]
    Router -->|"mode == 'workflow'"| WFNode["workflow_node (System Prompt + Field IDs)"]

    FormNode -->|"with_structured_output(SmartyFormOutput)"| LLM1["ChatOpenAI via OpenRouter"]
    WFNode -->|"with_structured_output(SmartyWorkflowOutput)"| LLM2["ChatOpenAI via OpenRouter"]

    LLM1 --> SanitizeForm["sanitize_form (re.compile regex check)"]
    LLM2 --> SanitizeWF["sanitize_workflow (prune unknown fieldIds)"]

    SanitizeForm --> Resp["AIChatResponse (reply + updatedForm)"]
    SanitizeWF --> RespWF["AIChatResponse (reply + updatedWorkflow)"]

    LLM1 -.->|"Tracing"| LS["LangSmith"]
    LLM2 -.->|"Tracing"| LS
```

---

## 7. Architecture Decision Records (ADRs)

### ADR-001: Structured Workflow Conditions over String Expressions

- **Context**: `first-prompt.md` sketched `conditions: string` (e.g. `"formIdParentsSalary > 100,000 && ..."`).
- **Decision**: Use structured `WorkflowCondition[]` with `conditionLogic: 'AND' | 'OR'`.
- **Rationale**: Eliminates `eval()` security risks, prevents syntax errors from LLM-generated expressions, enables deterministic Python evaluation, and allows the frontend to render readable condition badges.

### ADR-002: Structured Validation + Regex Hybrid

- **Context**: Relying solely on a regex string per field is awkward for numeric ranges, date bounds, and required toggles.
- **Decision**: Use `FieldValidation` (`required`, `min`, `max`, `minDate`, `maxDate`, `minLength`, `maxLength`, `pattern`, `errorMessage`).
- **Rationale**: Gives Smarty clean structured knobs while still supporting custom regex patterns with human-friendly error messages.

### ADR-003: Frontend-First Validation with Static Fixtures

- **Context**: `first-prompt.md` specifies building the frontend and testing with multiple static JSON forms first.
- **Decision**: Build Phase 1 with a decoupled `FormRenderer` and mock JSON fixtures before wiring FastAPI/LangGraph.
- **Rationale**: Proves the `SmartForm` schema can render any multi-page, validated form cleanly before investing in backend and LLM integration.

### ADR-004: Pre-seeded Demo Users for Multi-User Workflow Testing

- **Context**: Approval workflows require at least 2–3 distinct users (creator, applicant, approver(s)).
- **Decision**: Seed demo users on backend startup (e.g., `creator@smartformer.dev`, `principal@abc.edu`, `finance@abc.edu`, `applicant@gmail.com`) and expose a quick demo-login bar in the UI.
- **Rationale**: Makes end-to-end testing and capstone demos seamless without manual registration loops.
