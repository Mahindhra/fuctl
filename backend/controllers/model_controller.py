from flask import jsonify
from backend.config import Config
from backend.models.repositories import ModelRepository
from backend.services.ai_inference_service import AIInferenceService


def list_models_controller():
    rows = ModelRepository.list_all()
    best_model = None
    models_trained = False

    for row in rows:
        # Verify on-disk weights match DB trained status
        on_disk = AIInferenceService.is_model_available(row["model_name"])
        if row["status"] == "trained" and on_disk:
            models_trained = True
            if row["is_best_model"]:
                best_model = row["model_name"]
        elif not on_disk:
            row["status"] = "unavailable"

        if hasattr(row.get("evaluated_at"), "isoformat"):
            row["evaluated_at"] = row["evaluated_at"].isoformat()

    comparison_chart_path = Config.REPORTS_DIR / "model_comparison.png"
    comparison_chart = (
        "/reports/model_comparison.png" if comparison_chart_path.exists() else None
    )

    return (
        jsonify(
            {
                "models": rows,
                "best_model": best_model,
                "comparison_chart": comparison_chart,
                "models_trained": models_trained,
            }
        ),
        200,
    )
