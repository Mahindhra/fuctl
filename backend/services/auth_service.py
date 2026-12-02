from datetime import datetime, timedelta, timezone
from functools import wraps
from typing import Any, Callable
import jwt
from flask import g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from backend.config import Config
from backend.models.repositories import UserRepository


def hash_password(password: str) -> str:
    return generate_password_hash(password, method="pbkdf2:sha256", salt_length=16)


def verify_password(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def create_access_token(user: dict[str, Any]) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "role": user["role"],
        "iat": now,
        "exp": now + timedelta(hours=Config.JWT_EXPIRATION_HOURS),
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm="HS256")


def decode_token(token: str) -> dict[str, Any] | None:
    try:
        return jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def _extract_bearer_user() -> dict[str, Any] | None:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        return None
    token = auth_header.split(" ", 1)[1].strip()
    payload = decode_token(token)
    if not payload or "sub" not in payload:
        return None
    return UserRepository.find_by_id(int(payload["sub"]))


def require_auth(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = _extract_bearer_user()
        if not user:
            return jsonify({"error": "Authentication required."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def optional_auth(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        g.current_user = _extract_bearer_user()
        return fn(*args, **kwargs)

    return wrapper


def require_admin(fn: Callable):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = _extract_bearer_user()
        if not user:
            return jsonify({"error": "Authentication required."}), 401
        if user.get("role") != "admin":
            return jsonify({"error": "Administrator privileges required."}), 403
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
