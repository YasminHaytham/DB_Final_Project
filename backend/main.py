from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import admin, auth, books, cart, orders,  profile, reports

app = FastAPI(title="Bookstore API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
for router in (auth.router, books.router, cart.router, orders.router, orders.checkout_router, admin.router, profile.router, reports.router ):
    app.include_router(router)
