from flask import Blueprint
from backend.controllers.auth_controller import (
    login_controller,
    me_controller,
    register_controller,
)
from backend.services.auth_service import require_auth

auth_bp = Blueprint("auth", __name__)

auth_bp.add_url_rule("/api/register", view_func=register_controller, methods=["POST"])
auth_bp.add_url_rule("/api/login", view_func=login_controller, methods=["POST"])
auth_bp.add_url_rule("/api/me", view_func=require_auth(me_controller), methods=["GET"])
