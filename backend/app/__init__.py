from flask import Flask, jsonify
from dotenv import load_dotenv
from .extensions import db, migrate, jwt, limiter, cors

def create_app(config_object=None):
    load_dotenv()
    if config_object is None:
        from .config import Config
        config_object = Config
    app = Flask(__name__)
    app.config.from_object(config_object)
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    limiter.init_app(app)
    frontend_origins = [
        origin.strip()
        for origin in app.config["FRONTEND_ORIGIN"].split(",")
        if origin.strip()
    ]
    cors.init_app(app, resources={r"/api/*": {"origins": frontend_origins}})
    from . import models  # noqa: F401
    from .routes import register_blueprints
    register_blueprints(app)

    @app.get("/api/v1/health")
    def health():
        return jsonify({"success": True, "service": "yuvaa-yoga-api"})

    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"success": False, "message": "Resource not found"}), 404

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"success": False, "message": getattr(error, "description", "Bad request")}), 400

    return app
