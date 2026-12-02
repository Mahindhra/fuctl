from flask import Blueprint
from backend.controllers.model_controller import list_models_controller

model_bp = Blueprint("models", __name__)

model_bp.add_url_rule("/api/models", view_func=list_models_controller, methods=["GET"])
