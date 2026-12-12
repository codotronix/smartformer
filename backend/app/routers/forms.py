import json
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import FormModel, UserModel
from app.schemas.form import SmartForm, SmartFormCreate, SmartFormUpdate
from app.services.auth import get_current_user

router = APIRouter(prefix="/api/forms", tags=["forms"])


def model_to_smart_form(row: FormModel) -> SmartForm:
    schema = json.loads(row.schema_json)
    allowed = json.loads(row.allowed_users_json)
    return SmartForm(
        id=row.id,
        title=row.title,
        description=row.description,
        pages=schema.get("pages", []),
        workflow=schema.get("workflow", []),
        status=row.status,  # type: ignore[arg-type]
        privacy=row.privacy,  # type: ignore[arg-type]
        allowedUsers=allowed,
        createdBy=row.created_by,
        createdAt=row.created_at.isoformat() if row.created_at else None,
        updatedAt=row.updated_at.isoformat() if row.updated_at else None,
    )


def can_view_form(form: SmartForm, user_email: str) -> bool:
    if form.createdBy == user_email:
        return True
    if form.status != "published":
        return False
    if form.privacy == "public":
        return True
    return user_email in form.allowedUsers


@router.get("", response_model=list[SmartForm])
def list_forms(
    scope: str = Query(default="public", pattern="^(public|private|mine)$"),
    q: str = Query(default=""),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.query(FormModel).order_by(FormModel.updated_at.desc()).all()
    forms = [model_to_smart_form(r) for r in rows]

    if scope == "public":
        filtered = [f for f in forms if f.status == "published" and f.privacy == "public"]
    elif scope == "private":
        filtered = [
            f
            for f in forms
            if f.status == "published"
            and f.privacy == "private"
            and current_user.email in f.allowedUsers
        ]
    else:  # mine
        filtered = [f for f in forms if f.createdBy == current_user.email]

    query = q.strip().lower()
    if query:
        filtered = [
            f
            for f in filtered
            if query in f.title.lower() or query in (f.description or "").lower()
        ]
    return filtered


@router.get("/{form_id}", response_model=SmartForm)
def get_form(
    form_id: str,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(FormModel).filter(FormModel.id == form_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found.")
    form = model_to_smart_form(row)
    if not can_view_form(form, current_user.email):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
    return form


@router.post("", response_model=SmartForm, status_code=status.HTTP_201_CREATED)
def create_form(
    payload: SmartFormCreate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    form_id = payload.id or f"form-{uuid.uuid4().hex[:10]}"
    if db.query(FormModel).filter(FormModel.id == form_id).first():
        form_id = f"form-{uuid.uuid4().hex[:10]}"

    row = FormModel(
        id=form_id,
        title=payload.title,
        description=payload.description,
        schema_json=json.dumps(
            {
                "pages": [p.model_dump() for p in payload.pages],
                "workflow": [w.model_dump() for w in payload.workflow],
            }
        ),
        status=payload.status,
        privacy=payload.privacy,
        allowed_users_json=json.dumps(payload.allowedUsers),
        created_by=current_user.email,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return model_to_smart_form(row)


@router.put("/{form_id}", response_model=SmartForm)
def update_form(
    form_id: str,
    payload: SmartFormUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(FormModel).filter(FormModel.id == form_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found.")
    if row.created_by != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the form creator can update this form.",
        )

    schema = json.loads(row.schema_json)
    if payload.title is not None:
        row.title = payload.title
    if payload.description is not None:
        row.description = payload.description
    if payload.pages is not None:
        schema["pages"] = [p.model_dump() for p in payload.pages]
    if payload.workflow is not None:
        schema["workflow"] = [w.model_dump() for w in payload.workflow]
    row.schema_json = json.dumps(schema)

    if payload.status is not None:
        row.status = payload.status
    if payload.privacy is not None:
        row.privacy = payload.privacy
    if payload.allowedUsers is not None:
        row.allowed_users_json = json.dumps(payload.allowedUsers)

    db.commit()
    db.refresh(row)
    return model_to_smart_form(row)


@router.delete("/{form_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_form(
    form_id: str,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = db.query(FormModel).filter(FormModel.id == form_id).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Form not found.")
    if row.created_by != current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the form creator can delete this form.",
        )
    db.delete(row)
    db.commit()
