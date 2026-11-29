from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.dependencies import get_current_user

from app import crud, schemas
from app.config import settings
from app.database import get_db
from app.models import RefreshSession
from app.security import create_access_token, hash_refresh_token, create_refresh_token


router = APIRouter(prefix="/auth", tags=["Аутентификация"])


@router.post("/login", response_model=schemas.TokenResponse)
def login(
    credentials: schemas.LoginRequest,
    db: Session = Depends(get_db),
):
    user = crud.get_user_by_email(db, credentials.email)

    if user is None or not crud.verify_password(
        credentials.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверный email или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    refresh_token = create_refresh_token()
    now = datetime.now(timezone.utc)

    refresh_session = RefreshSession(
        token_hash=hash_refresh_token(refresh_token),
        user_id=user.id,
        expires_at=now + timedelta(days=settings.refresh_token_expire_days),
    )

    db.add(refresh_session)
    db.commit()

    return schemas.TokenResponse(
        access_token=create_access_token(user.id),
        refresh_token=refresh_token,
        token_type="bearer",
    )

@router.post("/refresh", response_model=schemas.TokenResponse)
def refresh_access_token(
    request: schemas.RefreshRequest,
    db: Session = Depends(get_db),
):
    token_hash = hash_refresh_token(request.refresh_token)

    refresh_session = (
        db.query(RefreshSession)
        .filter(RefreshSession.token_hash == token_hash)
        .first()
    )

    now = datetime.now(timezone.utc)

    if (
        refresh_session is None
        or refresh_session.revoked_at is not None
        or refresh_session.expires_at <= now
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh-токен недействителен или истёк",
        )

    return schemas.TokenResponse(
        access_token=create_access_token(refresh_session.user_id),
        refresh_token=request.refresh_token,
        token_type="bearer",
    )

@router.post("/logout")
def logout(
    request: schemas.RefreshRequest,
    db: Session = Depends(get_db),
):
    token_hash = hash_refresh_token(request.refresh_token)

    refresh_session = (
        db.query(RefreshSession)
        .filter(RefreshSession.token_hash == token_hash)
        .first()
    )

    if refresh_session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh-токен недействителен",
        )

    if refresh_session.revoked_at is None:
        refresh_session.revoked_at = datetime.now(timezone.utc)
        db.commit()

    return {"message": "Выход выполнен"}

@router.get("/me", response_model=schemas.UserResponse)
def read_current_user(
    current_user=Depends(get_current_user),
):
    return current_user
