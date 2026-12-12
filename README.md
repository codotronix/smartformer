# SmartFormer

![Agentic AI](https://img.shields.io/badge/Agentic%20AI-LangGraph%20%2B%20OpenRouter-7C3AED?style=flat-square&logo=langchain&logoColor=white)
![Observability](https://img.shields.io/badge/Observability-LangSmith-2563EB?style=flat-square)
![Frontend Coverage](https://img.shields.io/badge/Frontend%20Coverage-83%25-16A34A?style=flat-square)
![Backend Coverage](https://img.shields.io/badge/Backend%20Coverage-85%25-16A34A?style=flat-square)
![Frontend](https://img.shields.io/badge/React%2019-TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![Backend](https://img.shields.io/badge/FastAPI-Python%203.12%20%2B%20SQLite-009688?style=flat-square&logo=fastapi&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Multi--stage%20Build-2496ED?style=flat-square&logo=docker&logoColor=white)

**SmartFormer** is an AI-assisted form and approval-workflow builder. Users describe a form in plain English to **Smarty** (powered by LangGraph + OpenRouter), preview and test the multi-page form side-by-side, attach conditional approval workflows, and publish forms as public or private.

## Screenshots

> Replace `./docs/screenshots/smartformer-preview.svg` with a real screenshot of your running app.

![SmartFormer App Preview](./docs/screenshots/smartformer-preview.png)

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Python, FastAPI, SQLite (SQLAlchemy), JWT + `bcrypt`
- **AI Agent**: LangGraph + LangChain (`ChatOpenAI` via OpenRouter / OpenAI-compatible) + LangSmith tracing

## Documentation

- [docs/architecture.md](./docs/architecture.md) — PRD, SDD, schemas, API contracts, Mermaid diagrams, and ADRs
- [docs/execution-plan.md](./docs/execution-plan.md) — Phased implementation roadmap
- [docs/visual-guide.md](./docs/visual-guide.md) — Day/Night color tokens, typography, and motion standards
- [docs/testing-strategy.md](./docs/testing-strategy.md) — Multi-layer testing & pre-release verification gate
- [docs/scope.md](./docs/scope.md) — Proposed solution, acceptance criteria, and exclusions
- [docs/demo.md](./docs/demo.md) — Seeded test accounts, copy-pasteable prompts, and approval walkthrough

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
