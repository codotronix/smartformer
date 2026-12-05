import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import UserModel
from app.schemas.form import (
    AuthResponse,
    UserLoginRequest,
    UserPublic,
    UserRegisterRequest,
)
from app.services.auth import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _to_public_user(user: UserModel) -> UserPublic:
    return UserPublic(
        id=user.id,
        email=user.email,
        name=user.name,
        roleLabel=user.role_label,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(UserModel).filter(UserModel.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = UserModel(
        id=f"u-{uuid.uuid4().hex[:10]}",
        email=email,
        name=payload.name.strip(),
        password_hash=hash_password(payload.password),
        role_label=payload.roleLabel,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_public_user(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: UserLoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_public_user(user))


@router.get("/me", response_model=UserPublic)
def me(current_user: UserModel = Depends(get_current_user)):
    return _to_public_user(current_user)


@router.get("/demo-users", response_model=list[UserPublic])
def demo_users(db: Session = Depends(get_db)):
    users = (
        db.query(UserModel)
        .filter(UserModel.id.in_(["u-creator", "u-principal", "u-finance", "u-applicant"]))
        .all()
    )
    return [_to_public_user(u) for u in users]
