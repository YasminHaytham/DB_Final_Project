from fastapi import APIRouter, Depends, HTTPException
from contextlib import closing
import pymysql
from db import get_db
from schemas import SignupRequest, CustomerResponse, LoginRequest, TokenResponse, LogoutResponse
from security import hash_password, verify_password, make_token, current_user


router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/signup", response_model=CustomerResponse, status_code=201)
def signup(body: SignupRequest):
    insert_query = """
    INSERT INTO `user`
        (username, password_hashed, email, first_name,
         last_name, phone, shipping_address, `role`)
    VALUES (%s, %s, %s, %s, %s, %s, %s, 'Customer')
    """
    select_query = """
    SELECT
        user_id AS id,
        username,
        email,
        first_name,
        last_name,
        phone,
        shipping_address,
        `role`
        FROM `user`
        WHERE user_id = %s
    """
    hashed = hash_password(body.password)
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            try:
                cursor.execute(insert_query, (body.username, hashed, body.email, body.first_name,
                                              body.last_name, body.phone, body.shipping_address))
                new_user_id = cursor.lastrowid
                connection.commit()
            except pymysql.err.IntegrityError as e:
                connection.rollback()
                if e.args[0] == 1062:  # Duplicate entry
                    if "username" in str(e.args[1]):
                        raise HTTPException(status_code=409, detail="Username already exists")
                    raise HTTPException(status_code=409, detail="Email already exists")
                raise HTTPException(status_code=400, detail="Invalid signup data")
            cursor.execute(select_query, (new_user_id,))
            new_user = cursor.fetchone()
    return new_user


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
            cursor.callproc("logout", (user["user_id"],))
            connection.commit()
    return {"message": "Logged out"}