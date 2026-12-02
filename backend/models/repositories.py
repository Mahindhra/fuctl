import json
from typing import Any
from backend.database.connection import get_db_connection


class UserRepository:
    @staticmethod
    def find_by_email(email: str) -> dict[str, Any] | None:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                "SELECT id, full_name, email, password_hash, role, created_at FROM users WHERE email = %s",
                (email,),
            )
            row = cur.fetchone()
            cur.close()
            return row

    @staticmethod
    def find_by_id(user_id: int) -> dict[str, Any] | None:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                "SELECT id, full_name, email, role, created_at FROM users WHERE id = %s",
                (user_id,),
            )
            row = cur.fetchone()
            cur.close()
            return row

    @staticmethod
    def create_user(full_name: str, email: str, password_hash: str, role: str = "user") -> dict[str, Any]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                "INSERT INTO users (full_name, email, password_hash, role) VALUES (%s, %s, %s, %s)",
                (full_name, email, password_hash, role),
            )
            user_id = cur.lastrowid
            conn.commit()
            cur.execute(
                "SELECT id, full_name, email, role, created_at FROM users WHERE id = %s",
                (user_id,),
            )
            user = cur.fetchone()
            cur.close()
            return user

    @staticmethod
    def list_all() -> list[dict[str, Any]]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                "SELECT id, full_name, email, role, created_at FROM users ORDER BY created_at DESC"
            )
            rows = cur.fetchall()
            cur.close()
            return rows

    @staticmethod
    def update_role(user_id: int, role: str) -> dict[str, Any] | None:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute("UPDATE users SET role = %s WHERE id = %s", (role, user_id))
            conn.commit()
            cur.execute(
                "SELECT id, full_name, email, role, created_at FROM users WHERE id = %s",
                (user_id,),
            )
            row = cur.fetchone()
            cur.close()
            return row


class FlowerRepository:
    @staticmethod
    def list_species(search: str | None = None, category: str | None = None) -> list[dict[str, Any]]:
        query = """
            SELECT id, class_index, common_name, scientific_name, family, category,
                   origin_region, bloom_season, description, botanical_notes, image_url
            FROM flower_species
            WHERE 1=1
        """
        params: list[Any] = []
        if category:
            query += " AND category = %s"
            params.append(category)
        if search:
            like = f"%{search}%"
            query += " AND (common_name LIKE %s OR scientific_name LIKE %s OR family LIKE %s)"
            params.extend([like, like, like])
        query += " ORDER BY class_index ASC"

        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(query, tuple(params))
            rows = cur.fetchall()
            cur.close()
            return rows

    @staticmethod
    def list_categories() -> list[str]:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT DISTINCT category FROM flower_species ORDER BY category ASC")
            cats = [r[0] for r in cur.fetchall()]
            cur.close()
            return cats

    @staticmethod
    def find_by_id(species_id: int) -> dict[str, Any] | None:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                SELECT id, class_index, common_name, scientific_name, family, category,
                       origin_region, bloom_season, description, botanical_notes, image_url
                FROM flower_species WHERE id = %s
                """,
                (species_id,),
            )
            row = cur.fetchone()
            cur.close()
            return row

    @staticmethod
    def find_by_class_index(class_index: int) -> dict[str, Any] | None:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                SELECT id, class_index, common_name, scientific_name, family, category,
                       origin_region, bloom_season, description, botanical_notes, image_url
                FROM flower_species WHERE class_index = %s
                """,
                (class_index,),
            )
            row = cur.fetchone()
            cur.close()
            return row


class PredictionRepository:
    @staticmethod
    def create_prediction(
        user_id: int | None,
        species_id: int | None,
        model_name: str,
        predicted_species: str,
        scientific_name: str,
        confidence: float,
        inference_time_ms: float,
        image_path: str,
        heatmap_path: str | None,
        overlay_path: str | None,
        gradcam_summary: str | None,
        top_five: list[dict[str, Any]],
    ) -> dict[str, Any]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                INSERT INTO predictions (
                    user_id, species_id, model_name, predicted_species, scientific_name,
                    confidence, inference_time_ms, image_path, heatmap_path, overlay_path,
                    gradcam_summary
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    user_id,
                    species_id,
                    model_name,
                    predicted_species,
                    scientific_name,
                    confidence,
                    inference_time_ms,
                    image_path,
                    heatmap_path,
                    overlay_path,
                    gradcam_summary,
                ),
            )
            pred_id = cur.lastrowid

            for item in top_five:
                cur.execute(
                    """
                    INSERT INTO prediction_details (
                        prediction_id, species_id, rank_order, class_index,
                        species_name, scientific_name, confidence
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        pred_id,
                        item.get("species_id"),
                        item["rank"],
                        item["class_index"],
                        item["common_name"],
                        item.get("scientific_name", ""),
                        item["confidence"],
                    ),
                )

            conn.commit()
            cur.execute("SELECT created_at FROM predictions WHERE id = %s", (pred_id,))
            row = cur.fetchone()
            cur.close()
            return {"id": pred_id, "created_at": row["created_at"]}

    @staticmethod
    def list_by_user(user_id: int) -> list[dict[str, Any]]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                SELECT id, user_id, model_name, predicted_species, scientific_name,
                       confidence, inference_time_ms,
                       image_path AS image_url,
                       heatmap_path AS heatmap_url,
                       overlay_path AS overlay_url,
                       created_at
                FROM predictions
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT 100
                """,
                (user_id,),
            )
            rows = cur.fetchall()
            cur.close()
            return rows

    @staticmethod
    def get_user_stats(user_id: int) -> dict[str, Any]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                SELECT COUNT(*) AS total_predictions,
                       COALESCE(AVG(confidence), 0) AS average_confidence,
                       COUNT(DISTINCT predicted_species) AS distinct_species_count
                FROM predictions
                WHERE user_id = %s
                """,
                (user_id,),
            )
            agg = cur.fetchone()

            cur.execute(
                """
                SELECT predicted_species AS name, COUNT(*) AS count
                FROM predictions
                WHERE user_id = %s
                GROUP BY predicted_species
                ORDER BY count DESC
                LIMIT 8
                """,
                (user_id,),
            )
            species_dist = cur.fetchall()

            cur.execute(
                """
                SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS predictions
                FROM predictions
                WHERE user_id = %s
                GROUP BY month
                ORDER BY month ASC
                LIMIT 12
                """,
                (user_id,),
            )
            monthly = cur.fetchall()
            cur.close()

            top_species = species_dist[0]["name"] if species_dist else None
            return {
                "total_predictions": int(agg["total_predictions"] or 0),
                "average_confidence": float(agg["average_confidence"] or 0.0),
                "distinct_species_count": int(agg["distinct_species_count"] or 0),
                "top_species": top_species,
                "species_distribution": species_dist,
                "monthly_activity": monthly,
            }

    @staticmethod
    def get_admin_analytics() -> dict[str, Any]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute("SELECT COUNT(*) AS total_users FROM users")
            total_users = int(cur.fetchone()["total_users"])

            cur.execute(
                """
                SELECT COUNT(*) AS total_predictions,
                       COALESCE(AVG(confidence), 0) AS average_confidence
                FROM predictions
                """
            )
            pred_agg = cur.fetchone()

            cur.execute("SELECT COUNT(*) AS trained_count FROM model_details WHERE status = 'trained'")
            trained_count = int(cur.fetchone()["trained_count"])

            cur.execute(
                """
                SELECT model_name, COUNT(*) AS count
                FROM predictions
                GROUP BY model_name
                ORDER BY count DESC
                """
            )
            model_usage = cur.fetchall()

            cur.execute(
                """
                SELECT predicted_species AS name, COUNT(*) AS count
                FROM predictions
                GROUP BY predicted_species
                ORDER BY count DESC
                LIMIT 8
                """
            )
            top_flowers = cur.fetchall()

            cur.execute(
                """
                SELECT DATE_FORMAT(created_at, '%Y-%m') AS month, COUNT(*) AS count
                FROM predictions
                GROUP BY month
                ORDER BY month ASC
                LIMIT 12
                """
            )
            monthly = cur.fetchall()

            cur.execute(
                """
                SELECT p.id, p.user_id, u.full_name AS user_name, u.email AS user_email,
                       p.model_name, p.predicted_species, p.scientific_name,
                       p.confidence, p.inference_time_ms,
                       p.image_path AS image_url,
                       p.heatmap_path AS heatmap_url,
                       p.overlay_path AS overlay_url,
                       p.created_at
                FROM predictions p
                LEFT JOIN users u ON p.user_id = u.id
                ORDER BY p.created_at DESC
                LIMIT 30
                """
            )
            recent = cur.fetchall()
            cur.close()

            return {
                "total_users": total_users,
                "total_predictions": int(pred_agg["total_predictions"] or 0),
                "trained_models_count": trained_count,
                "average_confidence": float(pred_agg["average_confidence"] or 0.0),
                "model_usage": model_usage,
                "top_recognized_flowers": top_flowers,
                "monthly_predictions": monthly,
                "recent_activity": recent,
            }


class ModelRepository:
    @staticmethod
    def list_all() -> list[dict[str, Any]]:
        with get_db_connection() as conn:
            cur = conn.cursor(dictionary=True)
            cur.execute(
                """
                SELECT id, model_name, architecture, input_size, accuracy,
                       precision_score, recall_score, f1_score,
                       training_time_sec, inference_time_ms, parameters_millions,
                       epochs_trained, dataset_name, num_classes, is_best_model,
                       status, weights_path, evaluation_json, evaluated_at
                FROM model_details
                ORDER BY FIELD(model_name, 'EfficientNetB0', 'InceptionV3', 'MobileNetV2')
                """
            )
            rows = cur.fetchall()
            cur.close()
            for r in rows:
                extra = {}
                if r.get("evaluation_json"):
                    try:
                        extra = json.loads(r["evaluation_json"])
                    except json.JSONDecodeError:
                        extra = {}
                r.pop("evaluation_json", None)
                r["training_history"] = extra.get("training_history")
                r["confusion_matrix"] = extra.get("confusion_matrix")
                r["classification_report"] = extra.get("classification_report")
                r["report_charts"] = extra.get("report_charts")
                r["is_best_model"] = bool(r["is_best_model"])
            return rows

    @staticmethod
    def upsert_evaluation(payload: dict[str, Any]) -> None:
        with get_db_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO model_details (
                    model_name, architecture, input_size, accuracy,
                    precision_score, recall_score, f1_score,
                    training_time_sec, inference_time_ms, parameters_millions,
                    epochs_trained, dataset_name, num_classes, is_best_model,
                    status, weights_path, evaluation_json, evaluated_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
                ON DUPLICATE KEY UPDATE
                    architecture = VALUES(architecture),
                    input_size = VALUES(input_size),
                    accuracy = VALUES(accuracy),
                    precision_score = VALUES(precision_score),
                    recall_score = VALUES(recall_score),
                    f1_score = VALUES(f1_score),
                    training_time_sec = VALUES(training_time_sec),
                    inference_time_ms = VALUES(inference_time_ms),
                    parameters_millions = VALUES(parameters_millions),
                    epochs_trained = VALUES(epochs_trained),
                    dataset_name = VALUES(dataset_name),
                    num_classes = VALUES(num_classes),
                    is_best_model = VALUES(is_best_model),
                    status = VALUES(status),
                    weights_path = VALUES(weights_path),
                    evaluation_json = VALUES(evaluation_json),
                    evaluated_at = NOW()
                """,
                (
                    payload["model_name"],
                    payload["architecture"],
                    payload["input_size"],
                    payload["accuracy"],
                    payload["precision_score"],
                    payload["recall_score"],
                    payload["f1_score"],
                    payload["training_time_sec"],
                    payload["inference_time_ms"],
                    payload["parameters_millions"],
                    payload["epochs_trained"],
                    payload.get("dataset_name", "Oxford 102 Flowers"),
                    payload.get("num_classes", 102),
                    payload.get("is_best_model", False),
                    payload.get("status", "trained"),
                    payload["weights_path"],
                    json.dumps(payload.get("evaluation_extra", {})),
                ),
            )
            conn.commit()
            cur.close()
