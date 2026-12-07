import os
from fastapi import APIRouter, Depends, HTTPException, status
from langchain_core.messages import HumanMessage
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import AgentSettingsModel, UserModel
from app.schemas.ai import AgentSettingsResponse, AgentSettingsUpdate
from app.services.auth import get_current_user
from app.services.smarty_agent import (
    DEFAULT_OPENROUTER_MODEL,
    MissingAPIKeyError,
    OPENROUTER_BASE_URL,
    _build_llm,
)

router = APIRouter(prefix="/api/settings", tags=["settings"])


def _mask_key(key: str | None) -> str | None:
    if not key:
        return None
    clean = key.strip()
    if len(clean) <= 8:
        return "••••••••"
    return f"{clean[:4]}••••••••{clean[-4:]}"


def _build_response(row: AgentSettingsModel | None) -> AgentSettingsResponse:
    env_url = os.getenv("OPENROUTER_BASE_URL", OPENROUTER_BASE_URL).strip() or OPENROUTER_BASE_URL
    env_model = os.getenv("OPENROUTER_MODEL", DEFAULT_OPENROUTER_MODEL).strip() or DEFAULT_OPENROUTER_MODEL
    env_key = os.getenv("OPENROUTER_API_KEY", "").strip() or None

    base_url = (row.base_url if row and row.base_url else env_url)
    model_name = (row.model_name if row and row.model_name else env_model)
    custom_key = row.api_key if row and row.api_key else None
    effective_key = custom_key or env_key

    return AgentSettingsResponse(
        baseUrl=base_url,
        modelName=model_name,
        hasCustomKey=bool(custom_key),
        apiKeyPreview=_mask_key(effective_key),
        usingCustomConfig=bool(row and (row.base_url or row.model_name or row.api_key)),
    )


@router.get("/agent", response_model=AgentSettingsResponse)
def get_agent_settings(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(AgentSettingsModel)
        .filter(AgentSettingsModel.user_email == current_user.email)
        .first()
    )
    return _build_response(row)


@router.put("/agent", response_model=AgentSettingsResponse)
def update_agent_settings(
    payload: AgentSettingsUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(AgentSettingsModel)
        .filter(AgentSettingsModel.user_email == current_user.email)
        .first()
    )
    if row is None:
        row = AgentSettingsModel(user_email=current_user.email)
        db.add(row)

    if payload.baseUrl is not None:
        row.base_url = payload.baseUrl.strip() or None
    if payload.modelName is not None:
        row.model_name = payload.modelName.strip() or None
    if payload.apiKey is not None and payload.apiKey.strip():
        row.api_key = payload.apiKey.strip()

    db.commit()
    db.refresh(row)
    return _build_response(row)


@router.delete("/agent", response_model=AgentSettingsResponse)
def reset_agent_settings(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(AgentSettingsModel)
        .filter(AgentSettingsModel.user_email == current_user.email)
        .first()
    )
    if row is not None:
        db.delete(row)
        db.commit()
    return _build_response(None)


@router.post("/agent/test")
def test_agent_connection(
    payload: AgentSettingsUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(AgentSettingsModel)
        .filter(AgentSettingsModel.user_email == current_user.email)
        .first()
    )
    resolved_url = (
        (payload.baseUrl or "").strip()
        or (row.base_url if row else None)
        or os.getenv("OPENROUTER_BASE_URL", OPENROUTER_BASE_URL)
    )
    resolved_model = (
        (payload.modelName or "").strip()
        or (row.model_name if row else None)
        or os.getenv("OPENROUTER_MODEL", DEFAULT_OPENROUTER_MODEL)
    )
    resolved_key = (
        (payload.apiKey or "").strip()
        or (row.api_key if row else None)
        or os.getenv("OPENROUTER_API_KEY", "")
    )
    try:
        llm = _build_llm(
            api_key=resolved_key,
            base_url=resolved_url,
            model_name=resolved_model,
        )
        llm.invoke([HumanMessage(content="Reply with OK.")])
        return {"ok": True, "message": f"Connected to {resolved_model} successfully."}
    except MissingAPIKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Connection failed: {exc}",
        ) from exc
