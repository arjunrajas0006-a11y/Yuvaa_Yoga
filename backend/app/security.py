from functools import wraps
from flask import jsonify
from flask_jwt_extended import verify_jwt_in_request, get_jwt_identity
from .models import User

def current_user():
    identity = get_jwt_identity()
    return db_get_user(identity)

def db_get_user(identity):
    from .extensions import db
    try:
        return db.session.get(User, int(identity))
    except (TypeError, ValueError):
        return None

def roles_required(*allowed):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = current_user()
            if not user or user.status != "active":
                return jsonify({"success": False, "message": "Active account required"}), 403
            if user.role.name not in allowed:
                return jsonify({"success": False, "message": "Insufficient permissions"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator
