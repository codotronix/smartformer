import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import FormModel, SubmissionModel, UserModel
from app.routers.forms import can_view_form, model_to_smart_form
from app.schemas.form import (
    FormSubmission,
    FormSubmissionCreate,
    SubmissionActionRequest,
    WorkflowStepRecord,
)
from app.services.auth import get_current_user
from app.services.validator import validate_submission_data
from app.services.workflow_engine import apply_step_decision, build_initial_workflow

router = APIRouter(tags=["submissions"])


def model_to_submission(row: SubmissionModel) -> FormSubmission:
    history_raw = json.loads(row.history_json)
    return FormSubmission(
        id=row.id,
        formId=row.form_id,
        formTitle=row.form_title,
        submittedBy=row.submitted_by,
        submittedAt=row.submitted_at.isoformat() if row.submitted_at else "",
        data=json.loads(row.data_json),
        status=row.status,  # type: ignore[arg-type]
        currentStepIndex=row.current_step_index,
        history=[WorkflowStepRecord(**h) for h in history_raw],
    )


@router.post(
    "/api/forms/{form_id}/submit",
    response_model=FormSubmission,
    status_code=status.HTTP_201_CREATED,
)
def submit_form(
    form_id: str,
    payload: FormSubmissionCreate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(FormModel).filter(FormModel.id == form_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found.")

    form = model_to_smart_form(row)
    if form.status != "published":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot submit a draft form.",
        )
    if not can_view_form(form, current_user.email):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    errors = validate_submission_data(form, payload.data)
    if errors:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"message": "Validation failed.", "errors": errors},
        )

    sub_status, current_step_idx, history = build_initial_workflow(
        form.workflow, payload.data
    )

    sub = SubmissionModel(
        id=f"sub-{uuid.uuid4().hex[:10]}",
        form_id=form.id,
        form_title=form.title,
        submitted_by=current_user.email,
        data_json=json.dumps(payload.data),
        status=sub_status,
        current_step_index=current_step_idx,
        history_json=json.dumps([h.model_dump() for h in history]),
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)
    return model_to_submission(sub)


@router.get("/api/forms/{form_id}/submissions", response_model=list[FormSubmission])
def list_form_submissions(
    form_id: str,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    form_row = db.query(FormModel).filter(FormModel.id == form_id).first()
    if not form_row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found.")
    if form_row.created_by != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the form creator can view all submissions.",
        )

    rows = (
        db.query(SubmissionModel)
        .filter(SubmissionModel.form_id == form_id)
        .order_by(SubmissionModel.submitted_at.desc())
        .all()
    )
    return [model_to_submission(r) for r in rows]


@router.get("/api/submissions/pending", response_model=list[FormSubmission])
def list_pending_actions(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SubmissionModel)
        .filter(SubmissionModel.status == "in_review")
        .order_by(SubmissionModel.submitted_at.desc())
        .all()
    )
    pending: list[FormSubmission] = []
    for r in rows:
        sub = model_to_submission(r)
        if sub.currentStepIndex is not None and 0 <= sub.currentStepIndex < len(sub.history):
            if sub.history[sub.currentStepIndex].approverEmail == current_user.email:
                pending.append(sub)
    return pending


@router.get("/api/submissions/mine", response_model=list[FormSubmission])
def list_my_submissions(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(SubmissionModel)
        .filter(SubmissionModel.submitted_by == current_user.email)
        .order_by(SubmissionModel.submitted_at.desc())
        .all()
    )
    return [model_to_submission(r) for r in rows]


@router.post("/api/submissions/{submission_id}/action", response_model=FormSubmission)
def act_on_submission(
    submission_id: str,
    payload: SubmissionActionRequest,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(SubmissionModel).filter(SubmissionModel.id == submission_id).first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found."
        )

    sub = model_to_submission(row)
    if sub.status != "in_review" or sub.currentStepIndex is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This submission is already finalized.",
        )

    active_step = sub.history[sub.currentStepIndex]
    if active_step.approverEmail != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not the assigned approver for the current step.",
        )

    next_status, next_idx, updated_history = apply_step_decision(
        sub.history, sub.currentStepIndex, payload.decision, payload.comment
    )
    row.status = next_status
    row.current_step_index = next_idx
    row.history_json = json.dumps([h.model_dump() for h in updated_history])
    db.commit()
    db.refresh(row)
    return model_to_submission(row)
