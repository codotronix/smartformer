# syntax=docker/dockerfile:1.7

# --- Stage 1: Build React + Vite Frontend ---
FROM node:22-alpine AS frontend-builder
WORKDIR /build/frontend

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend/ ./
RUN npm run build


# --- Stage 2: Build Python Backend Virtualenv with uv ---
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS backend-builder
WORKDIR /build/backend

ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy

COPY backend/requirements.txt ./
RUN uv venv /app/.venv && \
    uv pip install --python /app/.venv/bin/python --no-cache -r requirements.txt


# --- Stage 3: Minimal Non-Root Production Runtime ---
FROM python:3.12-slim-bookworm AS runtime
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH" \
    DATABASE_URL="sqlite:////data/smartformer.db" \
    STATIC_DIR="/app/static"

RUN groupadd --system appgroup && \
    useradd --system --gid appgroup --home-dir /app appuser && \
    mkdir -p /data /app/static && \
    chown -R appuser:appgroup /data /app

COPY --from=backend-builder --chown=appuser:appgroup /app/.venv /app/.venv
COPY --chown=appuser:appgroup backend/app /app/app
COPY --chown=appuser:appgroup backend/reset_db.py /app/reset_db.py
COPY --from=frontend-builder --chown=appuser:appgroup /build/frontend/dist /app/static

USER appuser

EXPOSE 8000
VOLUME ["/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=3)" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
