from fastapi import APIRouter, Depends, HTTPException, status
from app.db.models import UserModel
from app.schemas.ai import AIChatRequest, AIChatResponse
from app.services.auth import get_current_user
from app.services.smarty_agent import MissingAPIKeyError, run_smarty_chat

router = APIRouter(prefix="/api/ai", tags=["ai"])


@router.post("/chat", response_model=AIChatResponse)
def ai_chat(
    payload: AIChatRequest,
    _current_user: UserModel = Depends(get_current_user),
):
    try:
        return run_smarty_chat(payload)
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
