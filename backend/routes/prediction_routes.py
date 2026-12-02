from flask import Blueprint
from backend.controllers.prediction_controller import (
    history_controller,
    predict_controller,
)
from backend.services.auth_service import optional_auth, require_auth

prediction_bp = Blueprint("prediction", __name__)

prediction_bp.add_url_rule(
    "/api/predict", view_func=optional_auth(predict_controller), methods=["POST"]
)
prediction_bp.add_url_rule(
    "/api/history", view_func=require_auth(history_controller), methods=["GET"]
)
