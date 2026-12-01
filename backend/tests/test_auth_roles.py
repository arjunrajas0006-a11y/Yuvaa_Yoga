import pytest

from app import create_app
from app.extensions import db
from app.models import CourseCategory, Role, User
from app.config import Config


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite://"
    JWT_SECRET_KEY = "test-jwt-secret-key-with-at-least-32-bytes"
    SECRET_KEY = "test-secret-key-with-at-least-32-bytes"
    FRONTEND_ORIGIN = "http://localhost:5173,http://localhost:5174"


@pytest.fixture
def test_app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        for name in ("admin", "member"):
            db.session.add(Role(name=name))
        db.session.commit()
        admin_role = Role.query.filter_by(name="admin").one()
        admin = User(full_name="Site Admin", email="admin@example.com", role=admin_role)
        admin.set_password("TestPassword123")
        db.session.add(admin)
        db.session.commit()
        yield app
        db.session.remove()
        db.drop_all()


def test_registration_creates_member_and_admin_routes_are_role_protected(test_app):
    app = test_app
    client = app.test_client()
    registered = client.post("/api/v1/auth/register", json={
        "full_name": "Yoga Member",
        "email": "member@example.com",
        "password": "MemberPassword123",
        "role": "admin",
    })
    assert registered.status_code == 201
    member_token = registered.get_json()["access_token"]
    assert registered.get_json()["user"]["role"] == "member"
    member_headers = {"Authorization": f"Bearer {member_token}"}
    current_user = client.get("/api/v1/auth/me", headers=member_headers)
    assert current_user.status_code == 200
    assert current_user.get_json()["user"]["role"] == "member"
    assert client.get("/api/v1/member/courses", headers={
        "Authorization": f"Bearer {member_token}",
    }).status_code == 200
    assert client.get("/api/v1/admin/dashboard", headers=member_headers).status_code == 403
    assert client.get("/api/v1/admin/dashboard").status_code == 401
    duplicate = client.post("/api/v1/auth/register", json={
        "full_name": "Duplicate Member",
        "email": "MEMBER@example.com",
        "password": "MemberPassword123",
    })
    assert duplicate.status_code == 409
    assert client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "incorrect-password",
    }).status_code == 401

    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    assert login.status_code == 200
    assert login.get_json()["user"]["role"] == "admin"
    assert client.get("/api/v1/admin/dashboard", headers={
        "Authorization": f"Bearer {login.get_json()['access_token']}",
    }).status_code == 200
    admin_headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}
    for path in (
        "/api/v1/admin/courses",
        "/api/v1/admin/categories",
        "/api/v1/admin/members",
        "/api/v1/admin/tests",
        "/api/v1/admin/enquiries",
        "/api/v1/admin/content/teachers",
        "/api/v1/admin/content/events",
        "/api/v1/admin/content/testimonials",
        "/api/v1/admin/content/sliders",
        "/api/v1/admin/content/gallery-categories",
        "/api/v1/admin/content/gallery-items",
        "/api/v1/admin/content/video-categories",
        "/api/v1/admin/content/videos",
        "/api/v1/admin/content/downloads",
        "/api/v1/admin/content/articles",
        "/api/v1/admin/content/partners",
    ):
        response = client.get(path, headers=admin_headers)
        assert response.status_code == 200, path


def test_public_frontend_api_routes_are_registered(test_app):
    app = test_app
    client = app.test_client()
    for path in (
        "/api/v1/health",
        "/api/v1/public/home",
        "/api/v1/public/courses",
        "/api/v1/public/teachers",
        "/api/v1/public/events",
        "/api/v1/public/gallery",
        "/api/v1/public/videos",
        "/api/v1/public/downloads",
        "/api/v1/public/articles",
    ):
        response = client.get(path)
        assert response.status_code == 200, path


def test_auth_routes_reject_malformed_payloads(test_app):
    client = test_app.test_client()
    assert client.post("/api/v1/auth/login", json=[]).status_code == 401
    assert client.post("/api/v1/auth/register", json=[]).status_code == 400
    assert client.post("/api/v1/auth/register", json={
        "full_name": 25,
        "email": "member@example.com",
        "password": "MemberPassword123",
    }).status_code == 400


def test_cors_allows_both_local_vite_ports(test_app):
    client = test_app.test_client()
    for origin in ("http://localhost:5173", "http://localhost:5174"):
        response = client.get("/api/v1/health", headers={"Origin": origin})
        assert response.headers["Access-Control-Allow-Origin"] == origin


def test_admin_can_create_course_with_full_detail_fields(test_app):
    with test_app.app_context():
        db.session.add(CourseCategory(name="Yoga", slug="yoga"))
        db.session.commit()
        category_id = CourseCategory.query.filter_by(slug="yoga").one().id

    client = test_app.test_client()
    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}
    response = client.post("/api/v1/admin/courses", headers=headers, json={
        "name": "Foundations of Yoga",
        "category_id": category_id,
        "actual_price": 1200,
        "final_price": 900,
        "lessons": 12,
        "language": "English",
        "skill_level": "Beginner",
        "certificate": True,
        "syllabus": "Breathing, posture, and meditation",
        "video_url": "https://example.com/intro",
        "inclusions": "Course material",
        "status": "published",
    })

    assert response.status_code == 201
    course = response.get_json()["data"]
    assert course["category_id"] == category_id
    assert course["lessons"] == 12
    assert course["certificate"] is True
    assert course["syllabus"] == "Breathing, posture, and meditation"
    assert course["video_url"] == "https://example.com/intro"
    assert course["inclusions"] == "Course material"
    assert course["skill_level"] == "Beginner"
    assert course["language"] == "English"
    public_detail = client.get("/api/v1/public/courses/foundations-of-yoga")
    assert public_detail.status_code == 200
    public_course = public_detail.get_json()["data"]
    assert public_course["syllabus"] == "Breathing, posture, and meditation"
    assert public_course["video_url"] == "https://example.com/intro"
    assert public_course["inclusions"] == "Course material"
    assert public_course["skill_level"] == "Beginner"
    update_response = client.patch(f"/api/v1/admin/courses/{course['id']}", headers=headers, json={
        "lessons": 16,
        "certificate": False,
        "language": "Tamil",
    })
    assert update_response.status_code == 200
    assert update_response.get_json()["data"]["lessons"] == 16
    assert update_response.get_json()["data"]["certificate"] is False
    assert update_response.get_json()["data"]["language"] == "Tamil"
    invalid_update = client.patch(f"/api/v1/admin/courses/{course['id']}", headers=headers, json={"lessons": -1})
    assert invalid_update.status_code == 400

    article_response = client.post("/api/v1/admin/content/articles", headers=headers, json={
        "title": "Yoga Journal Feature",
        "status": "published",
    })
    assert article_response.status_code == 201
    article_list = client.get("/api/v1/admin/content/articles", headers=headers)
    assert article_list.get_json()["data"][0]["slug"] == "yoga-journal-feature"
