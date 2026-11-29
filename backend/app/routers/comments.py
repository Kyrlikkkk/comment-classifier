from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app import crud, schemas
from app.dependencies import get_current_user
from app.database import get_db


router = APIRouter(prefix="/comments", tags=["Комментарии"])


@router.post("/", response_model=schemas.CommentResponse, status_code=status.HTTP_201_CREATED)
def create_comment(
    comment: schemas.CommentCreate,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return crud.create_comment(db, comment, current_user.id)


@router.get("/", response_model=list[schemas.CommentResponse])
def read_comments(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if skip < 0 or not 1 <= limit <= 100:
        raise HTTPException(status_code=400, detail="skip должен быть неотрицательным, limit — от 1 до 100")
    return crud.get_comments(db, user_id=current_user.id, skip=skip, limit=limit)


@router.get("/{comment_id}", response_model=schemas.CommentResponse)
def read_comment(comment_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    comment = crud.get_comment(db, comment_id)
    if comment is None:
        raise HTTPException(status_code=404, detail="Комментарий не найден")
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Нет доступа к этому комментарию")
    return comment


@router.patch("/{comment_id}", response_model=schemas.CommentResponse)
def edit_comment(
    comment_id: int,
    comment_data: schemas.CommentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    comment = crud.get_comment(db, comment_id)
    if comment is None:
        raise HTTPException(status_code=404, detail="Комментарий не найден")
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Нет доступа к этому комментарию")
    return crud.update_comment(db, comment, comment_data)


@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_comment(comment_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    comment = crud.get_comment(db, comment_id)
    if comment is None:
        raise HTTPException(status_code=404, detail="Комментарий не найден")
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Нет доступа к этому комментарию")
    crud.delete_comment(db, comment)