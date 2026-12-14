from fastapi import APIRouter

router = APIRouter(prefix="/books", tags=["books"])

@router.get("/")
def todo():
    return {"status": "todo"}
