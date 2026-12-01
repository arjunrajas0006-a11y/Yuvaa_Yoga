from .auth import bp as auth_bp
from .public import bp as public_bp
from .member import bp as member_bp
from .admin import bp as admin_bp

def register_blueprints(app):
    app.register_blueprint(auth_bp, url_prefix="/api/v1/auth")
    app.register_blueprint(public_bp, url_prefix="/api/v1/public")
    app.register_blueprint(member_bp, url_prefix="/api/v1/member")
    app.register_blueprint(admin_bp, url_prefix="/api/v1/admin")
