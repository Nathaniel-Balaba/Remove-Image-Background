import base64
import os
from flask import Blueprint, request, jsonify, current_app, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity, verify_jwt_in_request
from models import db, User, ImageHistory
from utils.file_utils import validate_file, save_upload, save_result
from utils.rembg_utils import remove_background

remove_bg_bp = Blueprint("remove_bg", __name__)


@remove_bg_bp.route("/api/remove-bg", methods=["POST"])
def remove_bg():
    # Optionally get identity (non-required JWT)
    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        pass

    # Check usage limit for non-premium users
    if user_id:
        user = db.session.get(User, user_id)
        if user and not user.is_premium:
            limit = current_app.config["FREE_USAGE_LIMIT"]
            if user.usage_count >= limit:
                return jsonify({
                    "error": f"Free usage limit of {limit} images reached. Upgrade to Premium for unlimited access."
                }), 403
    else:
        # Anonymous users: track via session or just allow (no tracking)
        pass

    if "file" not in request.files:
        return jsonify({"error": "No file provided."}), 400

    file = request.files["file"]
    is_valid, error_msg = validate_file(file)
    if not is_valid:
        return jsonify({"error": error_msg}), 400

    try:
        upload_path, upload_name = save_upload(file)

        # Remove background
        result_image = remove_background(upload_path)

        # Save result
        result_path, result_name = save_result(result_image, upload_name)

        # Clean up upload
        try:
            os.remove(upload_path)
        except Exception:
            pass

        # Encode result as base64
        with open(result_path, "rb") as f:
            result_b64 = base64.b64encode(f.read()).decode("utf-8")

        # Save to history if authenticated
        if user_id:
            user = db.session.get(User, user_id)
            if user:
                user.usage_count += 1
                history_entry = ImageHistory(
                    user_id=user_id,
                    original_filename=file.filename,
                    result_filename=result_name,
                    file_size=os.path.getsize(result_path),
                )
                db.session.add(history_entry)
                db.session.commit()

        return jsonify({
            "success": True,
            "image": f"data:image/png;base64,{result_b64}",
            "filename": result_name,
        })

    except Exception as e:
        current_app.logger.error(f"Background removal error: {e}")
        return jsonify({"error": "An error occurred during processing. Please try again."}), 500
