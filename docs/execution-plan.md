# SmartFormer — End-to-End Execution Plan

> **How to use this document**: Work through the phases sequentially. Before starting a phase, read [architecture.md](./architecture.md). Update the checkboxes (`[ ]` -> `[x]`) as tasks are completed and verified.

---

## Phase 1: Frontend Foundation, Schema & Static Form Renderer
**Goal**: Prove that our TypeScript `SmartForm` interface and `FormRenderer` can render any multi-page, validated form cleanly using static JSON fixtures.

### Tasks
- [x] **1.1 Scaffold Frontend**:
  - Initialize Vite + React + TypeScript + Tailwind CSS in `frontend/`.
  - Install `lucide-react` for clean UI icons.
- [x] **1.2 Define Shared TypeScript Types**:
  - Create `frontend/src/types/form.ts` matching Section 3 of `docs/architecture.md` (`SmartForm`, `SmartFormPage`, `SmartFormField`, `SmartWorkflowStep`, `FormSubmission`, `User`).
- [x] **1.3 Build Form Validation & Rendering Engine**:
  - Create `frontend/src/utils/validation.ts` (validates `required`, `min`, `max`, `minDate`, `maxDate`, `minLength`, `maxLength`, `pattern` regex, email/tel defaults).
  - Create `frontend/src/components/FormRenderer.tsx`:
    - Multi-page step indicator + Next/Previous/Submit navigation.
    - Supports all 9 input types (`text`, `textarea`, `number`, `email`, `date`, `tel`, `select`, `radio`, `checkbox`).
    - Inline validation error messages + `helpText`.
- [x] **1.4 Build Workflow Visualizer**:
  - Create `frontend/src/components/WorkflowVisualizer.tsx` to render `SmartWorkflowStep[]` as clean step cards with approver email and human-readable condition pills.
- [x] **1.5 Build App Shell & Mocked Views**:
  - Sidebar/top navigation for all 6 sections: *Create Form and Workflow*, *Public Forms*, *Private Forms*, *My Forms*, *Pending Actions*, *Workflow Status*.
  - Create 3 rich static JSON fixtures in `frontend/src/data/mockForms.ts` (e.g., *ABC International School Admission* multi-page form with conditional workflow, *Employee Expense Reimbursement*, *Simple Event RSVP*) and wire them into the UI so every tab is interactive even before the backend exists.
- [x] **1.6 Phase 1 Verification**:
  - Run `npm run build` and `npm run lint` (or `tsc --noEmit`) with zero errors.
  - Manually verify multi-page navigation, field validations, and workflow visualization in the browser.

---

## Phase 2: Backend API, SQLite Persistence & Workflow Engine
**Goal**: Replace static mocks with a real FastAPI + SQLite backend supporting auth, form CRUD, submissions, and conditional workflow execution.

### Tasks
- [x] **2.1 Scaffold Backend**:
  - Create `backend/` with `pyproject.toml` or `requirements.txt` (`fastapi`, `uvicorn`, `pydantic`, `sqlalchemy`, `passlib[bcrypt]`, `pyjwt`, `python-dotenv`, `langchain`, `langchain-openai`, `langgraph`).
  - Configure CORS for the Vite dev server (`http://localhost:5173`).
- [x] **2.2 Pydantic Schemas & Validation Parity**:
  - Create `backend/app/schemas/form.py` mirroring `frontend/src/types/form.ts`.
  - Create `backend/app/services/validator.py` to validate submission payloads server-side against `SmartForm`.
- [x] **2.3 Database & Auth**:
  - Set up SQLite database (`backend/smartformer.db`) and tables (`users`, `forms`, `submissions`).
  - Implement JWT auth (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`, `/api/auth/demo-users`).
  - Seed 4 demo users + 2 sample published forms on startup if DB is empty.
- [x] **2.4 Forms & Submissions Endpoints**:
  - Implement `/api/forms` CRUD with `public` / `private` / `draft` access checks.
  - Implement `backend/app/services/workflow_engine.py`:
    - Evaluates `WorkflowCondition[]` (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `contains`, `in`) with `AND`/`OR` logic.
    - Advances submission through active steps on `approved`, or terminates on `rejected`.
  - Implement `/api/forms/{id}/submit`, `/api/submissions/pending`, `/api/submissions/mine`, `/api/submissions/{id}/action`.
- [x] **2.5 Phase 2 Verification**:
  - Write `pytest` unit & API tests for `validator.py`, `workflow_engine.py`, auth, and submission lifecycle.
  - Verify all tests pass.

---

## Phase 3: Smarty AI Agent (LangGraph + OpenRouter)
**Goal**: Power the *Create Form and Workflow* chat with Smarty using OpenRouter and structured output.

### Tasks
- [x] **3.1 Configure OpenRouter Client**:
  - Read `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` (with a sensible default) from `backend/.env`.
- [x] **3.2 Build Smarty Agent**:
  - Create `backend/app/services/smarty_agent.py` using LangGraph/LangChain structured output.
  - Support `mode='form'` (creates or iteratively edits `SmartForm` pages/fields/validations) and `mode='workflow'` (creates `SmartWorkflowStep[]` referencing valid `fieldId`s).
  - Validate generated regex patterns with `re.compile` and sanitize/repair invalid `fieldId` references before returning.
- [x] **3.3 Expose `/api/ai/chat`**:
  - Wire endpoint to `smarty_agent.py` with clean error handling (e.g., missing API key, rate limits).
- [x] **3.4 Phase 3 Verification**:
  - Test form creation, conversational field splitting/editing, and conditional workflow generation via API / pytest (with mocked LLM in unit tests + live smoke test with OpenRouter).

---

## Phase 4: Full-Stack Integration & Polish
**Goal**: Connect the React frontend to the FastAPI backend and polish the end-to-end experience.

### Tasks
- [x] **4.1 Frontend API Client & Auth Context**:
  - Add `frontend/src/api/client.ts` with JWT token handling.
  - Build clean Login / Register page with a **Demo User Quick-Login** panel.
- [x] **4.2 Wire Split-Pane Builder**:
  - Connect Smarty chat to `/api/ai/chat`.
  - Maintain an undo stack for AI-generated form updates.
  - Wire `Save Draft`, `Create Workflow`, and `Publish` (Public vs Private with allowed emails input).
- [x] **4.3 Wire Dashboard & Approval Loops**:
  - Connect *Public Forms*, *Private Forms*, *My Forms* (with Submissions viewer), *Pending Actions* (Approve/Reject + comment), and *Workflow Status* (stepper UI).
- [x] **4.4 End-to-End Verification**:
  - Walk through the complete scenario from `first-prompt.md`:
    1. Log in as Creator -> ask Smarty to create *ABC International School Admission* form -> refine fields -> add conditional workflow -> publish as Public.
    2. Log in as Applicant -> find in *Public Forms* -> test validation errors -> submit valid form.
    3. Verify *Workflow Status* shows `in_review` -> log in as Approver -> see in *Pending Actions* -> Approve -> verify final `approved` status.
  - Update `README.md` with clear setup & run instructions.

---

## Phase 5: Visual Identity, Home Landing Page & About Page
**Goal**: Establish a cohesive visual design system (`docs/visual-guide.md`), give Smarty & SmartFormer a distinct SVG mascot/favicon, and add a Home landing page and About page.

### Tasks
- [x] **5.0 Visual Guide**:
  - Create `docs/visual-guide.md` defining Day & Night color tokens, typography, card/button surfaces, micro-animations, and dual-theme rules.
  - Reference `docs/visual-guide.md` in `AGENTS.md`.
- [x] **5.1 Smarty SVG Identity & Favicon**:
  - Create a custom SVG face icon for Smarty (`frontend/src/components/SmartyAvatar.tsx`) and save `frontend/public/favicon.svg` linked in `frontend/index.html`.
  - Display Smarty's SVG face in the chat header, assistant message avatars, and app branding.
- [x] **5.2 Home / Landing Page**:
  - Create `frontend/src/components/HomePage.tsx` with interactive cards for all core workflows (*Create Form & Workflow*, *Public Forms*, *Private Forms*, *My Forms*, *Pending Actions* with live badge, *Workflow Status*, and *About*).
  - Set `home` as the default landing view after login (and add **Home** to the sidebar).
- [x] **5.3 About Page**:
  - Create `frontend/src/components/AboutPage.tsx` explaining what SmartFormer is, how Smarty works, how conditional approval workflows work, and how to get started.
- [x] **5.4 Phase 5 Verification**:
  - Verify `npm run build` (`tsc -b && vite build`) passes with zero errors in both Day and Night modes.
- [x] **5.5 Signup Confirm Password & Animated Home Hero Demo**:
  - Add a Confirm Password (`re-password`) field with mismatch validation on the Signup tab of `LoginScreen.tsx`.
  - Build a lightweight, data-driven looping demo component (`frontend/src/components/HeroDemo.tsx`) showing Smarty creating a form from a prompt and applying a follow-up edit in real time, and integrate it into the `HomePage.tsx` hero section (supporting both Day and Night modes).
