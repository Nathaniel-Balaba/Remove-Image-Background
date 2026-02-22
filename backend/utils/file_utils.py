import os
import uuid
from flask import current_app
from werkzeug.utils import secure_filename


ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


def allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


def validate_file(file) -> tuple[bool, str]:
    """Returns (is_valid, error_message)."""
    if not file or file.filename == "":
        return False, "No file selected."

    if not allowed_file(file.filename):
        return False, "Invalid file type. Only JPG, JPEG, and PNG are allowed."

    # Read content to check size
    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)

    if size > MAX_FILE_SIZE:
        return False, "File size exceeds the 5MB limit."

    return True, ""


def save_upload(file) -> str:
    """Save uploaded file and return its path."""
    filename = secure_filename(file.filename)
    ext = filename.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{ext}"
    upload_folder = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_folder, exist_ok=True)
    path = os.path.join(upload_folder, unique_name)
    file.save(path)
    return path, unique_name


def save_result(image, original_filename: str) -> str:
    """Save processed PIL image and return filename."""
    result_folder = current_app.config["RESULT_FOLDER"]
    os.makedirs(result_folder, exist_ok=True)
    result_name = f"result_{uuid.uuid4().hex}.png"
    result_path = os.path.join(result_folder, result_name)
    image.save(result_path, "PNG")
    return result_path, result_name
