from fastapi import APIRouter
from fastapi import FastAPI
from app.routers.health import router as health_router


app = FastAPI(title="Bookstore API", version="0.1.0")
app.include_router(health_router)
@app.get("/")
def root():
    return {"message": "Bookstore API"}