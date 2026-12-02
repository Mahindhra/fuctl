import uuid
from pathlib import Path
from PIL import Image, UnidentifiedImageError
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename
from backend.config import Config


def validate_and_save_upload(file_storage: FileStorage) -> tuple[Path, str]:
    """Validate uploaded image (extension, size, PIL decode) and save safely."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No image file provided.")

    safe_name = secure_filename(file_storage.filename)
    ext = safe_name.rsplit(".", 1)[-1].lower() if "." in safe_name else ""
    if ext not in Config.ALLOWED_EXTENSIONS:
        raise ValueError("Invalid image format. Only JPG, JPEG, and PNG are allowed.")

    Config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    dest_path = Config.UPLOAD_DIR / unique_name
    file_storage.save(dest_path)

    if dest_path.stat().st_size == 0:
        dest_path.unlink(missing_ok=True)
        raise ValueError("Uploaded file is empty.")

    if dest_path.stat().st_size > Config.MAX_CONTENT_LENGTH:
        dest_path.unlink(missing_ok=True)
        raise ValueError("Uploaded image exceeds the 10 MB size limit.")

    try:
        with Image.open(dest_path) as img:
            img.verify()
    except (UnidentifiedImageError, OSError):
        dest_path.unlink(missing_ok=True)
        raise ValueError("Uploaded file is corrupted or not a valid image.")

    return dest_path, f"/uploads/{unique_name}"
