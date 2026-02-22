from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, User, ImageHistory

history_bp = Blueprint("history", __name__)


@history_bp.route("/api/history", methods=["GET"])
@jwt_required()
def get_history():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    items = (
        ImageHistory.query
        .filter_by(user_id=user_id)
        .order_by(ImageHistory.created_at.desc())
        .limit(20)
        .all()
    )

    return jsonify({
        "history": [item.to_dict() for item in items],
        "usage_count": user.usage_count,
        "is_premium": user.is_premium,
    })
