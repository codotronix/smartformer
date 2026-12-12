# SmartFormer — Project Scope

## 1. Proposed Solution
- **AI-Assisted Conversational Builder**: A split-pane workspace where users describe forms in plain English to **Smarty** (LangGraph + OpenRouter / OpenAI-compatible LLM) and see a live interactive multi-page preview update side-by-side, with synced **Undo / Redo** and **New** session controls.
- **Unified Schema & Dual Validation**: A synchronized TypeScript (`frontend/src/types/form.ts`) and Pydantic (`backend/app/schemas/form.py`) schema supporting 9 input types, multi-page navigation, regex patterns, and structured bounds (`required`, `min`, `max`, `minDate`, `maxDate`, `minLength`, `maxLength`), enforced both client-side and server-side.
- **Deterministic Conditional Approval Workflows**: Sequential email-based approval steps (`SmartWorkflowStep[]`) with structured `AND`/`OR` field conditions evaluated safely in Python (`workflow_engine.py`, without `eval()`).
- **Access Control & Collaboration Views**: JWT-authenticated workspace with **Home**, **Create Form & Workflow**, **Public Forms**, **Private Forms** (email allowlist), **My Forms** (responses + searchable accordion approval timeline), **Pending Actions** (Approve/Reject with comments), **Workflow Status**, **Settings -> Agent (LLM)**, and **About** — with Day/Night theme support.
- **Zero-Setup Persistence & Deployment**: SQLite persistence (`smartformer.db`) with seeded demo accounts (`reset_db.py`) and a multi-stage `Dockerfile` + `docker-compose.yml` for single-container deployment.

---

## 2. Acceptance Criteria
- Users can register (with password confirmation), log in via JWT, and switch between Day and Night modes.
- Users can ask Smarty to generate a multi-page form, iteratively edit fields/validations in chat, undo/redo edits with synced Smarty memory, switch to Workflow mode to add conditional email approvals, save drafts, and publish as Public or Private.
- Form fillers can discover Public Forms and authorized Private Forms, see inline validation errors on invalid inputs, and submit valid multi-page forms.
- Backend deterministically evaluates workflow conditions on submission, routes active steps to each approver's **Pending Actions** inbox, records comments and timestamps on Approve/Reject, and updates **Workflow Status** and **My Forms -> View Responses** with a chronological timeline.
- Users can override the LLM endpoint, model name, and API key (and test the connection) in **Settings -> Agent (LLM)** without restarting the server.
- Automated verification passes: `npm test` (`3/3`), `npm run build` (`tsc -b && vite build`), and `pytest -v` (`8/8`).

---

## 3. Exclusions
- **No External Integrations**: Email/SMS notifications, Slack webhooks, calendar syncing, CRM connectors, and payment gateways are out of scope for the MVP (approvals are surfaced in-app via **Pending Actions**).
- **No Arbitrary Code / `eval()` Conditions**: Free-form JavaScript/Python condition scripts are excluded in favor of structured `WorkflowCondition[]` rules.
- **No File/Binary Upload Fields**: Attachment/file-upload inputs and cloud object storage (e.g., S3) are excluded from the MVP field types.
- **No Drag-and-Drop Canvas Editor**: Form layout editing is conversational via Smarty rather than a manual drag-and-drop grid builder.
- **No Enterprise SSO / RBAC**: OAuth/SAML SSO and fine-grained organization roles are excluded; authentication uses email/password + JWT.
