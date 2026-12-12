# SmartFormer — Testing Strategy

> **Goal**: Catch schema mismatches, serialization edge cases (e.g., Python `None` -> JSON `null`), workflow logic bugs, and UI regressions *before* anything reaches production.

---

## 1. The Testing Pyramid for SmartFormer

| Layer | Scope | Tools | When to Run |
|---|---|---|---|
| **1. Unit & Component Tests** | Validation engine, React components (`FormRenderer`, `BuilderWorkspace`, `SubmissionAccordionList`), workflow evaluator, AI sanitizers | `pytest` (backend), `Vitest` + `@testing-library/react` + `jsdom` (frontend) | After every code edit |
| **2. API Integration Tests** | Auth, form access control, submissions, multi-step approvals | FastAPI `TestClient` + isolated temp SQLite DB | After every backend change |
| **3. AI Agent Tests** | LangGraph routing (`form_node` / `workflow_node`), structured output | Mocked LLM (`pytest`) + live OpenRouter smoke test + LangSmith traces | Whenever prompts, schemas, or models change |
| **4. Build & E2E Smoke** | TypeScript strictness, Vite bundle, critical user journeys in Day/Night | `npm run build`, browser walkthrough, Docker `/api/health` | Before every release / merge |

---

## 2. Key Risk Areas & How We Test Them

### A. Backend <-> Frontend Serialization Boundary (`null` vs `undefined`)
- **Risk**: FastAPI/Pydantic serializes optional `None` fields as JSON `null`, whereas TypeScript `?:` types assume `undefined`. Loose checks like `!== undefined` fail on `null` (e.g., `text.length > null` coerces `null` to `0`).
- **Control**:
  - Frontend validators must always use `!= null` for optional numeric/length bounds and truthy checks for strings/patterns.
  - `frontend/src/utils/validation.test.ts` explicitly feeds **FastAPI-shaped `null` payloads** into `validateField` and `validatePage`.

### B. Deterministic Workflow Engine (`workflow_engine.py`)
- **Risk**: Wrong operator comparisons (numeric vs ISO date strings), `AND` vs `OR` logic errors, or skipped steps blocking advancement.
- **Control**: Unit tests in `backend/tests/test_workflow_and_validator.py` cover numeric thresholds, date bounds, skipped steps, multi-step advancement, and immediate termination on `rejected`.

### C. Access Control & Submission Lifecycle
- **Risk**: Unauthorized users viewing `draft` or `private` forms, or acting on workflow steps assigned to someone else.
- **Control**: `backend/tests/test_api.py` tests the full multi-user flow (`applicant@gmail.com` -> `finance@abc.edu` -> `principal@abc.edu`) end-to-end against SQLite.

### D. Smarty AI Guardrails
- **Risk**: LLM returns an invalid regex (crashing form validation) or references a hallucinated `fieldId` in a workflow condition.
- **Control**: `sanitize_form` (`re.compile`) and `sanitize_workflow` (`fieldId` pruning) are unit-tested in `backend/tests/test_smarty_agent.py`.

---

## 3. Pre-Release Verification Gate

Run all automated checks before shipping:

```bash
# 1. Frontend unit & component tests (Vitest + React Testing Library) and production build
cd frontend && npm test && npm run build

# 2. Backend unit & API integration tests
cd backend && .venv/bin/pytest -v

# 3. Seed/reset integrity check
cd backend && .venv/bin/python reset_db.py
```

### Manual E2E Browser Checklist (Day & Night Modes)
1. **Auth**: Sign up with mismatched passwords (expect inline error), then sign in with a seeded account.
2. **Home & About**: Verify Hero demo loops smoothly, cards show accurate counts, and About page loads cleanly.
3. **Builder**: Ask Smarty to create a form -> refine a field -> click **Undo** -> click **Create Workflow** -> **Save Draft** -> **Publish** -> click **New** to verify clean reset.
4. **Multi-Page Form Fill**: Log in as `applicant@gmail.com`, open **ABC International School — Admission Application**, fill Page 1, click **Next** -> Page 2 -> Page 3 -> **Submit**.
5. **Approval Loop**: Check **Workflow Status** (`In Review`), approve sequentially as `finance@abc.edu` and `principal@abc.edu` in **Pending Actions**, and verify final `Approved` state.
6. **Container Smoke Check**: `docker compose up --build -d` and verify `http://localhost:8000/api/health` returns `{"status":"ok"}`.
