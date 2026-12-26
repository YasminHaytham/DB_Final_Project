import os, hmac, hashlib, secrets
from datetime import datetime, timedelta, timezone
import jwt
from dotenv import load_dotenv
from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

load_dotenv()
SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-change-me")
bearer = HTTPBearer(auto_error=False)

def hash_password(password:str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode() , salt=salt, n=2**14, r=8, p=1)
    return salt.hex() + "$" + digest.hex()


def verify_password(password:str, hashed:str) -> bool:
    try:
        salt_hex, digest_hex = hashed.split("$")
        digest= hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1)
    except ValueError:
        return False
    return hmac.compare_digest(digest.hex(), digest_hex)


def make_token(user_id: int , role: str) -> str:
    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=1)
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm="HS256")
    return token

def current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if not creds:
        raise HTTPException(status_code=401, detail="Not Signed In")
    try:
        data = jwt.decode(creds.credentials, SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid Token or Expired Token")
    return {"user_id": int(data["sub"]), "role": data["role"]}


def require_admin (user = Depends(current_user)):
    if user["role"] != "Admin":
        raise HTTPException(status_code=403, detail="Admins Only")
    return user


def require_customer(user=Depends(current_user)):
    if user["role"] != "Customer":
        raise HTTPException(status_code=403, detail="Customer account required")
    return user
