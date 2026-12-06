# SmartFormer

**SmartFormer** is an AI-assisted form and approval-workflow builder. Users describe a form in plain English to **Smarty** (powered by LangGraph + OpenRouter), preview and test the multi-page form side-by-side, attach conditional approval workflows, and publish forms as public or private.

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Python, FastAPI, SQLite (SQLAlchemy), JWT + `bcrypt`
- **AI Agent**: LangGraph + LangChain (`ChatOpenAI` via OpenRouter)

## Documentation
- [docs/architecture.md](./docs/architecture.md) — PRD, SDD, schemas, API contracts, and ADRs
- [docs/execution-plan.md](./docs/execution-plan.md) — Phased implementation roadmap
- [docs/demo.md](./docs/demo.md) — Seeded test accounts and multi-user approval walkthrough

---

## Setup & Running Locally

### 1. Backend
```bash
cd backend
cp .env.example .env
# Edit .env and add your OPENROUTER_API_KEY and OPENROUTER_MODEL

source .venv/bin/activate   # or create with: uv venv .venv && uv pip install -r requirements.txt
uvicorn app.main:app --reload
```
The API runs at `http://127.0.0.1:8000` (health check: `/api/health`).

To reset the SQLite database back to the initial seeded demo users, forms, and submissions:
```bash
cd backend
.venv/bin/python reset_db.py
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The app runs at `http://localhost:5173` and proxies `/api/*` to the FastAPI backend.

---

## Deploying with Docker

SmartFormer uses a multi-stage `Dockerfile` (Node 22 Alpine for Vite + `uv` Python 3.12 builder + non-root slim runtime serving both the API and static SPA on port `8000` with a persistent `/data` volume for SQLite).

```bash
# Ensure backend/.env exists with your OPENROUTER_API_KEY and JWT_SECRET
docker compose up --build -d
```

Open `http://localhost:8000` (health check: `http://localhost:8000/api/health`).

---

## Running Tests & Build
```bash
# Backend unit & API tests
cd backend && .venv/bin/pytest -v

# Frontend typecheck & production build
cd frontend && npm run build
```
