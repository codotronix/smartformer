from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import AgentSettingsModel, UserModel
from app.schemas.ai import AIChatRequest, AIChatResponse
from app.services.auth import get_current_user
from app.services.smarty_agent import MissingAPIKeyError, run_smarty_chat

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    payload: AIChatRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    override = (
        db.query(AgentSettingsModel)
        .filter(AgentSettingsModel.user_email == current_user.email)
        .first()
    )
    try:
        return run_smarty_chat(
            payload,
            api_key=override.api_key if override else None,
            base_url=override.base_url if override else None,
            model_name=override.model_name if override else None,
        )
    except MissingAPIKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Smarty AI service error: {exc}",
        ) from exc
