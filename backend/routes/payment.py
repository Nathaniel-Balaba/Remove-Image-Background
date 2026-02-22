import stripe
import os
from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from models import db, User

payment_bp = Blueprint("payment", __name__)


@payment_bp.route("/api/payment/create-checkout", methods=["POST"])
@jwt_required()
def create_checkout():
    user_id = get_jwt_identity()
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    if user.is_premium:
        return jsonify({"error": "You are already a Premium member."}), 400

    stripe.api_key = current_app.config["STRIPE_SECRET_KEY"]
    price_id = current_app.config["STRIPE_PRICE_ID"]

    if not stripe.api_key or not price_id:
        return jsonify({"error": "Payment not configured. Please add Stripe keys to .env."}), 503

    try:
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[{"price": price_id, "quantity": 1}],
            mode="payment",
            success_url=request.host_url + "?payment=success",
            cancel_url=request.host_url + "?payment=cancelled",
            metadata={"user_id": str(user_id)},
        )
        return jsonify({"checkout_url": session.url})
    except Exception as e:
        current_app.logger.error(f"Stripe error: {e}")
        return jsonify({"error": "Failed to create checkout session."}), 500


@payment_bp.route("/api/payment/webhook", methods=["POST"])
def webhook():
    payload = request.get_data(as_text=True)
    sig_header = request.headers.get("Stripe-Signature", "")
    webhook_secret = current_app.config["STRIPE_WEBHOOK_SECRET"]
    stripe.api_key = current_app.config["STRIPE_SECRET_KEY"]

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
    except (ValueError, stripe.error.SignatureVerificationError) as e:
        return jsonify({"error": str(e)}), 400

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        user_id = session.get("metadata", {}).get("user_id")
        if user_id:
            user = db.session.get(User, int(user_id))
            if user:
                user.is_premium = True
                db.session.commit()

    return jsonify({"status": "ok"})
