# AGENTS.md — Instructions for AI Agents

Welcome to **SmartFormer**, an AI-assisted form and approval-workflow builder.

## Mandatory Pre-Work Reading
Before making any architectural decisions, scaffolding files, or writing code in this repository, you **MUST** read and understand:
1. [docs/architecture.md](./docs/architecture.md) — Product requirements, unified TypeScript/Pydantic schemas, SQLite database design, API contracts, AI agent design, and Architecture Decision Records (ADRs).
2. [docs/execution-plan.md](./docs/execution-plan.md) — Phased implementation roadmap and verification checklist.
3. [docs/visual-guide.md](./docs/visual-guide.md) — Day/Night color tokens, typography, motion standards, and Smarty brand identity (mandatory for any UI/UX work).

For original product context, you may also reference [first-prompt.md](./first-prompt.md).

## Project Structure (Target)
- `docs/` — Architecture, execution plan, and design decisions.
- `frontend/` — React + TypeScript + Vite + Tailwind CSS application.
- `backend/` — Python + FastAPI + SQLite + LangChain/LangGraph (OpenRouter) service.

## Key Engineering Rules
1. **Schema Parity**: Keep `frontend/src/types/form.ts` and `backend/app/schemas/form.py` strictly synchronized with `docs/architecture.md`.
2. **No `eval()` in Workflows**: Workflow conditions are structured `WorkflowCondition[]` objects evaluated deterministically in Python (`workflow_engine.py`), never raw string expressions.
3. **Update Progress**: When you complete tasks in `docs/execution-plan.md`, check off the corresponding items (`[x]`) so the next agent knows the exact project state.
4. **Secrets**: Never commit `.env` files or API keys (e.g., `OPENROUTER_API_KEY`). Use `.env.example` templates instead.
5. **Verify Before Finishing**: Always run the relevant build/typecheck (`npm run build` / `tsc --noEmit`) or backend tests (`pytest`) after making changes.
