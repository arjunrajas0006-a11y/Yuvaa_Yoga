from flask import Blueprint, request, jsonify
from datetime import datetime, timezone
import hashlib
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from email_validator import validate_email, EmailNotValidError
from ..extensions import db, limiter
from ..models import User, Role, PasswordResetToken
from ..utils import error

bp = Blueprint("auth", __name__)

@bp.post("/register")
@limiter.limit("5 per hour")
def register():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide registration details.")
    name = data.get("full_name")
    email = data.get("email")
    password = data.get("password")
    phone = data.get("phone") or ""
    if not isinstance(name, str) or not isinstance(email, str) or not isinstance(password, str) or not isinstance(phone, str):
        return error("Name, email, password, and phone must be text values.")
    name, email, phone = name.strip(), email.strip().lower(), phone.strip()
    if not 2 <= len(name) <= 160:
        return error("Full name must be between 2 and 160 characters.")
    if not 10 <= len(password) <= 256:
        return error("Password must be between 10 and 256 characters.")
    if len(phone) > 30:
        return error("Phone number cannot exceed 30 characters.")
    try:
        email = validate_email(email, check_deliverability=False).normalized
    except EmailNotValidError:
        return error("Enter a valid email address.")
    if User.query.filter_by(email=email).first():
        return error("An account with this email already exists.", 409)
    role = Role.query.filter_by(name="member").first()
    if not role:
        role = Role(name="member")
        db.session.add(role)
        db.session.flush()
    user = User(full_name=name, email=email, phone=phone, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    token = create_access_token(identity=str(user.id))
    return jsonify({"success": True, "access_token": token, "user": {"id": user.id, "full_name": user.full_name, "email": user.email, "role": role.name}}), 201

@bp.post("/login")
@limiter.limit("10 per minute")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Invalid email or password.", 401)
    email, password = data.get("email"), data.get("password")
    if not isinstance(email, str) or not isinstance(password, str) or len(password) > 1024:
        return error("Invalid email or password.", 401)
    email = email.strip().lower()
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password) or user.status != "active":
        return error("Invalid email or password.", 401)
    token = create_access_token(identity=str(user.id))
    return jsonify({"success": True, "access_token": token, "user": {"id": user.id, "full_name": user.full_name, "email": user.email, "role": user.role.name}})

@bp.get("/me")
@jwt_required()
def me():
    user = db.session.get(User, int(get_jwt_identity()))
    if not user or user.status != "active":
        return error("Account not available.", 404)
    return jsonify({"success": True, "user": {"id": user.id, "full_name": user.full_name, "email": user.email, "phone": user.phone, "role": user.role.name}})


@bp.post("/forgot-password")
@limiter.limit("5 per hour")
def forgot_password():
    return error("Password reset email delivery is not configured.", 503)


@bp.post("/reset-password")
@limiter.limit("5 per hour")
def reset_password():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide a reset token and password.")
    token, password = data.get("token"), data.get("password")
    if (not isinstance(token, str) or not token or not isinstance(password, str)
            or not 10 <= len(password) <= 256):
        return error("A reset token and a password of 10 to 256 characters are required.")
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    reset = PasswordResetToken.query.filter_by(token_hash=token_hash, used_at=None).first()
    now = datetime.now(timezone.utc)
    if not reset:
        return error("Reset token is invalid or expired.", 400)
    expires_at = reset.expires_at
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if not reset.user or reset.user.status != "active" or not expires_at or expires_at <= now:
        return error("Reset token is invalid or expired.", 400)
    reset.user.set_password(password)
    reset.used_at = now
    db.session.commit()
    return jsonify({"success": True, "message": "Password updated."})
