from fastapi import APIRouter

router = APIRouter(prefix="/cart", tags=["cart"])

@router.get("/")
def todo():
    return {"status": "todo"}
