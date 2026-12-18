from fastapi import APIRouter, Depends, HTTPException
from contextlib import closing
from db import get_db
from schemas import LoginRequest, TokenResponse, LogoutResponse
from security import hash_password, verify_password, make_token, current_user


router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest):
    query = """
    SELECT
        user_id AS id,
        username,
        email,
        first_name,
        last_name,
        phone,
        shipping_address,
        role,
        password_hashed
        FROM `user`
        WHERE username = %s
    """
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.execute(query, (body.username,))
            user = cursor.fetchone()

    if not user or not verify_password(body.password, user["password_hashed"]):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    return {
        "access_token": make_token(user["id"], user["role"]), "user" : user
        }


@router.post("/logout", response_model=LogoutResponse)
def logout(user = Depends(current_user)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            cursor.callproc("logout_user", (user["user_id"],))
            connection.commit()
    return {"message": "Logged out"}