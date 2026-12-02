from flask import g, jsonify, request
from backend.models.repositories import PredictionRepository
from backend.services.ai_inference_service import (
    AIInferenceService,
    ModelUnavailableError,
)
from backend.services.image_service import validate_and_save_upload


def predict_controller():
    if "image" not in request.files:
        return jsonify({"error": "No image field provided in multipart request."}), 400

    model_name = request.form.get("model_name", "EfficientNetB0").strip()

    try:
        saved_path, image_url = validate_and_save_upload(request.files["image"])
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400

    try:
        result = AIInferenceService.predict(
            image_path=saved_path,
            image_url=image_url,
            model_name=model_name,
        )
    except ModelUnavailableError as exc:
        saved_path.unlink(missing_ok=True)
        return jsonify({"error": str(exc)}), 503
    except ValueError as exc:
        saved_path.unlink(missing_ok=True)
        return jsonify({"error": str(exc)}), 400

    current_user = getattr(g, "current_user", None)
    user_id = current_user["id"] if current_user else None

    saved = PredictionRepository.create_prediction(
        user_id=user_id,
        species_id=result.get("species_id"),
        model_name=result["model_used"],
        predicted_species=result["predicted_label"],
        scientific_name=result["scientific_name"],
        confidence=result["confidence"],
        inference_time_ms=result["inference_time_ms"],
        image_path=image_url,
        heatmap_path=result["gradcam"]["heatmap_url"],
        overlay_path=result["gradcam"]["overlay_url"],
        gradcam_summary=result["gradcam"]["activation_summary"],
        top_five=result["top_five"],
    )

    result["prediction_id"] = saved["id"]
    created_at = saved["created_at"]
    result["created_at"] = (
        created_at.isoformat() if hasattr(created_at, "isoformat") else str(created_at)
    )
    return jsonify(result), 200


def history_controller():
    user = g.current_user
    history = PredictionRepository.list_by_user(user["id"])
    for item in history:
        if hasattr(item.get("created_at"), "isoformat"):
            item["created_at"] = item["created_at"].isoformat()
    stats = PredictionRepository.get_user_stats(user["id"])
    stats["recent_predictions"] = history[:6]
    return jsonify({"history": history, "stats": stats}), 200
