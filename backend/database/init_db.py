"""Initialize MySQL schema, seed 102 Oxford flower species, and register model rows."""

import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

import mysql.connector
from werkzeug.security import generate_password_hash
from backend.config import Config
from database.oxford102_catalog import get_species_records

DEFAULT_MODELS = [
    ("InceptionV3", "InceptionV3 (ImageNet + Fine-Tuned Head)", "299x299", 22.0, "AI_Model/saved_models/InceptionV3_best.keras"),
    ("MobileNetV2", "MobileNetV2 (Inverted Residuals + Fine-Tuned Head)", "224x224", 2.4, "AI_Model/saved_models/MobileNetV2_best.keras"),
    ("EfficientNetB0", "EfficientNetB0 (Compound Scaling + Fine-Tuned Head)", "224x224", 4.2, "AI_Model/saved_models/EfficientNetB0_best.keras"),
]


def initialize_database():
    schema_path = BASE_DIR / "database" / "schema.sql"
    schema_sql = schema_path.read_text(encoding="utf-8")

    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        charset="utf8mb4",
    )
    cursor = conn.cursor()
    for statement in schema_sql.split(";"):
        stmt = statement.strip()
        if stmt:
            cursor.execute(stmt)
    conn.commit()
    cursor.close()
    conn.close()

    # Now connect directly to flower_ai_recognition and seed reference data
    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        port=Config.MYSQL_PORT,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DATABASE,
        charset="utf8mb4",
    )
    cursor = conn.cursor()

    species_sql = """
        INSERT INTO flower_species
            (class_index, common_name, scientific_name, family, category,
             origin_region, bloom_season, description, botanical_notes, image_url)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON DUPLICATE KEY UPDATE
            common_name = VALUES(common_name),
            scientific_name = VALUES(scientific_name),
            family = VALUES(family),
            category = VALUES(category),
            origin_region = VALUES(origin_region),
            bloom_season = VALUES(bloom_season),
            description = VALUES(description),
            botanical_notes = VALUES(botanical_notes)
    """
    for rec in get_species_records():
        thumb_path = Config.SPECIES_THUMB_DIR / f"class_{rec['class_index']:03d}.jpg"
        thumb_url = (
            f"/uploads/species/class_{rec['class_index']:03d}.jpg"
            if thumb_path.exists()
            else None
        )
        cursor.execute(
            species_sql,
            (
                rec["class_index"],
                rec["common_name"],
                rec["scientific_name"],
                rec["family"],
                rec["category"],
                rec["origin_region"],
                rec["bloom_season"],
                rec["description"],
                rec["botanical_notes"],
                thumb_url,
            ),
        )

    model_sql = """
        INSERT IGNORE INTO model_details
            (model_name, architecture, input_size, parameters_millions, status, weights_path)
        VALUES (%s, %s, %s, %s, 'unavailable', %s)
    """
    for name, arch, inp, params, wpath in DEFAULT_MODELS:
        cursor.execute(model_sql, (name, arch, inp, params, wpath))

    # Optional admin account bootstrap when configured via env
    if Config.DEFAULT_ADMIN_EMAIL and Config.DEFAULT_ADMIN_PASSWORD:
        cursor.execute(
            "SELECT id FROM users WHERE email = %s", (Config.DEFAULT_ADMIN_EMAIL,)
        )
        if not cursor.fetchone():
            cursor.execute(
                """
                INSERT INTO users (full_name, email, password_hash, role)
                VALUES (%s, %s, %s, 'admin')
                """,
                (
                    "FloraVision Administrator",
                    Config.DEFAULT_ADMIN_EMAIL,
                    generate_password_hash(Config.DEFAULT_ADMIN_PASSWORD),
                ),
            )

    conn.commit()
    cursor.close()
    conn.close()

    eval_summary_path = Config.EVALUATION_DIR / "evaluation_summary.json"
    if eval_summary_path.exists():
        import json
        from backend.models.repositories import ModelRepository

        summaries = json.loads(eval_summary_path.read_text(encoding="utf-8"))
        for item in summaries:
            ModelRepository.upsert_evaluation(item)
        print(f"Synced {len(summaries)} evaluated model records from evaluation_summary.json.")

    print("Database schema and Oxford 102 catalog initialized successfully.")


if __name__ == "__main__":
    initialize_database()
