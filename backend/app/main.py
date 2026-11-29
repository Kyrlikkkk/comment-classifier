from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import users, comments, auth


app = FastAPI(
    title="Comment Classifier API",
    description="API для классификации комментариев",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(comments.router)
app.include_router(auth.router)


@app.get("/")
def read_root():
    return {"message": "Comment Classifier API работает!"}
