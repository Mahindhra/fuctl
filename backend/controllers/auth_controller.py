import re
from flask import g, jsonify, request
from backend.models.repositories import UserRepository
from backend.services.auth_service import (
    create_access_token,
    hash_password,
    verify_password,
)

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def register_controller():
    data = request.get_json(silent=True) or {}
    full_name = str(data.get("full_name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if len(full_name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not EMAIL_REGEX.match(email):
        return jsonify({"error": "Invalid email address."}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters."}), 400

    if UserRepository.find_by_email(email):
        return jsonify({"error": "An account with this email already exists."}), 409

    user = UserRepository.create_user(
        full_name=full_name,
        email=email,
        password_hash=hash_password(password),
        role="user",
    )
    token = create_access_token(user)
    return jsonify({"token": token, "user": _serialize_user(user)}), 201


def login_controller():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user_row = UserRepository.find_by_email(email)
    if not user_row or not verify_password(user_row["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    user = {k: v for k, v in user_row.items() if k != "password_hash"}
    token = create_access_token(user)
    return jsonify({"token": token, "user": _serialize_user(user)}), 200


def me_controller():
    return jsonify({"user": _serialize_user(g.current_user)}), 200


def _serialize_user(user: dict) -> dict:
    created = user.get("created_at")
    return {
        "id": user["id"],
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"],
        "created_at": created.isoformat() if hasattr(created, "isoformat") else str(created),
    }
