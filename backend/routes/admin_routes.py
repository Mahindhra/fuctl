from flask import Blueprint
from backend.controllers.admin_controller import (
    admin_analytics_controller,
    update_user_role_controller,
)
from backend.services.auth_service import require_admin

admin_bp = Blueprint("admin", __name__)

admin_bp.add_url_rule(
    "/api/admin/analytics",
    view_func=require_admin(admin_analytics_controller),
    methods=["GET"],
)
admin_bp.add_url_rule(
    "/api/admin/users/<int:user_id>/role",
    view_func=require_admin(update_user_role_controller),
    methods=["PATCH"],
)
