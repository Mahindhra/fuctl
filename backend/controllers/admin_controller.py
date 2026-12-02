from flask import jsonify, request
from backend.models.repositories import PredictionRepository, UserRepository


def admin_analytics_controller():
    analytics = PredictionRepository.get_admin_analytics()
    for item in analytics["recent_activity"]:
        if hasattr(item.get("created_at"), "isoformat"):
            item["created_at"] = item["created_at"].isoformat()

    users = UserRepository.list_all()
    for u in users:
        if hasattr(u.get("created_at"), "isoformat"):
            u["created_at"] = u["created_at"].isoformat()
    analytics["users"] = users
    return jsonify(analytics), 200


def update_user_role_controller(user_id: int):
    data = request.get_json(silent=True) or {}
    role = data.get("role")
    if role not in ("user", "admin"):
        return jsonify({"error": "Role must be 'user' or 'admin'."}), 400

    updated = UserRepository.update_role(user_id, role)
    if not updated:
        return jsonify({"error": "User not found."}), 404
    if hasattr(updated.get("created_at"), "isoformat"):
        updated["created_at"] = updated["created_at"].isoformat()
    return jsonify({"user": updated}), 200
