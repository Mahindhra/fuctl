import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = Path(__file__).resolve().parent

os.environ.setdefault("KERAS_HOME", str(BASE_DIR / ".keras_cache"))
os.environ.setdefault("MPLCONFIGDIR", str(BASE_DIR / ".mpl_cache"))

load_dotenv(BACKEND_DIR / ".env")


class Config:
    FLASK_ENV = os.getenv("FLASK_ENV", "development")
    FLASK_PORT = int(os.getenv("FLASK_PORT", "5001"))
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-floravision-change-in-production")
    JWT_EXPIRATION_HOURS = int(os.getenv("JWT_EXPIRATION_HOURS", "24"))

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    MYSQL_HOST = os.getenv("MYSQL_HOST", "127.0.0.1")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
    MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "flower_ai_recognition")

    UPLOAD_DIR = BASE_DIR / "uploads"
    GRADCAM_DIR = UPLOAD_DIR / "gradcam"
    SPECIES_THUMB_DIR = UPLOAD_DIR / "species"
    REPORTS_DIR = BASE_DIR / "reports"
    SAVED_MODELS_DIR = BASE_DIR / "AI_Model" / "saved_models"
    EVALUATION_DIR = BASE_DIR / "AI_Model" / "evaluation"
    DATASET_DIR = BASE_DIR / "AI_Model" / "dataset"

    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
    ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}

    DEFAULT_ADMIN_EMAIL = os.getenv("DEFAULT_ADMIN_EMAIL", "")
    DEFAULT_ADMIN_PASSWORD = os.getenv("DEFAULT_ADMIN_PASSWORD", "")
