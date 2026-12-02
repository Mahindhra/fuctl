from flask import Blueprint
from backend.controllers.flower_controller import (
    get_flower_controller,
    list_flowers_controller,
)

flower_bp = Blueprint("flowers", __name__)

flower_bp.add_url_rule("/api/flowers", view_func=list_flowers_controller, methods=["GET"])
flower_bp.add_url_rule(
    "/api/flowers/<int:species_id>", view_func=get_flower_controller, methods=["GET"]
)
