import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import Config
from models import db
from routes.remove_bg import remove_bg_bp
from routes.auth import auth_bp
from routes.history import history_bp
from routes.payment import payment_bp


def create_app():
    app = Flask(__name__, static_folder="../frontend", static_url_path="")
    app.config.from_object(Config)

    # Extensions
    CORS(app, supports_credentials=True)
    db.init_app(app)
    JWTManager(app)

    # Ensure folders exist
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(app.config["RESULT_FOLDER"], exist_ok=True)

    # Blueprints
    app.register_blueprint(remove_bg_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(history_bp)
    app.register_blueprint(payment_bp)

    # Serve frontend index.html for non-API routes
    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_frontend(path):
        if path and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, "index.html")

    # Error handlers
    @app.errorhandler(413)
    def file_too_large(e):
        return jsonify({"error": "File size exceeds the 5MB limit."}), 413

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Route not found."}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error."}), 500

    # Create DB tables
    with app.app_context():
        db.create_all()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)
