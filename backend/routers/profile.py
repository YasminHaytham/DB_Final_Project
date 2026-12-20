from contextlib import closing
import pymysql
from fastapi import APIRouter, Depends, HTTPException, Response

from db import get_db
from schemas import ProfileResponse, ProfileUpdateRequest, PasswordChangeRequest
from security import current_user, hash_password, verify_password

router = APIRouter(prefix="/profile", tags=["profile"])

PROFILE_COLUMNS = ("user_id AS id, username, email, first_name, last_name, "
                   "phone, shipping_address, `role`")

def load_profile(cursor, user_id):
    query = f"SELECT {PROFILE_COLUMNS} FROM `user` WHERE user_id = %s"
    cursor.execute(query, (user_id,))
    row= cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="User not found")
    return row

@router.get("", response_model=ProfileResponse)
def get_profile(user=Depends(current_user)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            profile = load_profile(cursor, user["user_id"])
        return profile


@router.patch("", response_model=ProfileResponse)
def update_profile(body: ProfileUpdateRequest, user=Depends(current_user)):
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    set_clause = ", ".join(f"{field} = %s" for field in updates)
    params = list(updates.values()) + [user["user_id"]]

    query = f"UPDATE `user` SET {set_clause} WHERE user_id = %s"
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            try:
                cursor.execute(query, params)
                connection.commit()
            except pymysql.err.IntegrityError as e:
                if e.args[0] == 1062:  # Duplicate entry
                    raise HTTPException(status_code=409, detail="Email already exists")
                raise HTTPException(status_code=400, detail="Invalid profile data")
            return load_profile(cursor, user["user_id"])


@router.patch("/password", status_code=204)
def change_password(body: PasswordChangeRequest, user=Depends(current_user)):
    with closing(get_db()) as connection:
        with connection.cursor() as cursor:
            query = "SELECT password_hashed FROM `user` WHERE user_id = %s"
            cursor.execute(query, (user["user_id"],))
            row = cursor.fetchone()
            if not row or not verify_password(body.current_password, row["password_hashed"]):
                raise HTTPException(status_code=400, detail="Incorrect current password")
            new_hashed = hash_password(body.new_password)
            update_query = "UPDATE `user` SET password_hashed = %s WHERE user_id = %s"
            cursor.execute(update_query, (new_hashed, user["user_id"]))
            connection.commit()
    return Response(status_code=204)