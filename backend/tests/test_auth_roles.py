import pytest

from app import create_app
from app.extensions import db
from app.models import Course, CourseCategory, CourseEnquiry, Enrolment, Event, OnlineTest, Partner, Payment, Role, Teacher, TestQuestion as Question, User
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
        "/api/v1/admin/content/course-meetings",
        "/api/v1/admin/content/about-categories",
        "/api/v1/admin/content/about-content",
        "/api/v1/admin/content/clients",
    ):
        response = client.get(path, headers=admin_headers)
        assert response.status_code == 200, path


def test_public_frontend_api_routes_are_registered(test_app):
    app = test_app
    client = app.test_client()
    for path in (
        "/api/v1/health",
        "/api/v1/public/home",
        "/api/v1/public/about",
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


def test_admin_dashboard_reports_real_counts_activity_and_payment_requests(test_app):
    app = test_app
    with app.app_context():
        member_role = Role.query.filter_by(name="member").one()
        member = User(full_name="Yoga Member", email="member@example.com", role=member_role)
        member.set_password("MemberPassword123")
        course = Course(name="Yoga Basics", slug="yoga-basics", status="published")
        teacher = Teacher(name="Yoga Teacher", slug="yoga-teacher", status="active")
        event = Event(name="Yoga Workshop", slug="yoga-workshop", status="published")
        db.session.add_all([member, course, teacher, event])
        db.session.flush()
        db.session.add(CourseEnquiry(name="Interested Student", email="student@example.com", message="Course details"))
        db.session.add(Payment(
            user_id=member.id,
            course_id=course.id,
            provider="unconfigured",
            amount=100,
            status="pending",
        ))
        db.session.commit()

    client = app.test_client()
    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}
    response = client.get("/api/v1/admin/dashboard", headers=headers)

    assert response.status_code == 200
    data = response.get_json()["data"]
    assert data["members"] == 1
    assert data["published_courses"] == 1
    assert data["published_events"] == 1
    assert data["active_teachers"] == 1
    assert len(data["monthly_enquiries"]) == 12
    assert len(data["yearly_members"]) == 5
    assert sum(item["count"] for item in data["monthly_enquiries"]) == 1
    assert data["recent_payments"][0]["billing_name"] == "Yoga Member"
    assert data["recent_payments"][0]["course"] == "Yoga Basics"
    assert data["recent_payments"][0]["status"] == "pending"


def test_admin_enquiry_workflow_returns_contact_details_and_preserves_notes(test_app):
    with test_app.app_context():
        enquiry = CourseEnquiry(
            name="Interested Student",
            email="student@example.com",
            phone="+1 555 0100",
            message="Please send the next course dates.",
            enquiry_type="contact",
            admin_notes="Call after 5 PM.",
        )
        db.session.add(enquiry)
        db.session.commit()
        enquiry_id = enquiry.id

    client = test_app.test_client()
    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}

    listed = client.get("/api/v1/admin/enquiries", headers=headers)
    assert listed.status_code == 200
    item = next(row for row in listed.get_json()["data"] if row["id"] == enquiry_id)
    assert item["email"] == "student@example.com"
    assert item["message"] == "Please send the next course dates."
    assert item["admin_notes"] == "Call after 5 PM."

    updated = client.patch(f"/api/v1/admin/enquiries/{enquiry_id}", headers=headers, json={
        "status": "contacted",
        "admin_notes": "Sent the next course dates.",
    })
    assert updated.status_code == 200
    refreshed = client.get("/api/v1/admin/enquiries", headers=headers)
    updated_item = next(row for row in refreshed.get_json()["data"] if row["id"] == enquiry_id)
    assert updated_item["status"] == "contacted"
    assert updated_item["admin_notes"] == "Sent the next course dates."


def test_admin_can_edit_and_remove_members_categories_and_enquiries(test_app):
    client = test_app.test_client()
    registration = client.post("/api/v1/auth/register", json={
        "full_name": "Yoga Member",
        "email": "member@example.com",
        "password": "MemberPassword123",
    })
    member_id = registration.get_json()["user"]["id"]

    with test_app.app_context():
        enquiry = CourseEnquiry(name="Visitor", email="visitor@example.com", message="Question")
        db.session.add(enquiry)
        db.session.commit()
        enquiry_id = enquiry.id

    admin_login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    admin_headers = {"Authorization": f"Bearer {admin_login.get_json()['access_token']}"}

    member_update = client.patch(f"/api/v1/admin/members/{member_id}", headers=admin_headers, json={
        "full_name": "Yoga Student",
    })
    assert member_update.status_code == 200
    member_deactivate = client.patch(f"/api/v1/admin/members/{member_id}", headers=admin_headers, json={
        "status": "disabled",
    })
    assert member_deactivate.status_code == 200
    member_login = client.post("/api/v1/auth/login", json={
        "email": "member@example.com",
        "password": "MemberPassword123",
    })
    assert member_login.status_code == 401

    category_response = client.post("/api/v1/admin/categories", headers=admin_headers, json={
        "name": "Wellness",
    })
    category_id = category_response.get_json()["data"]["id"]
    category_deactivate = client.patch(f"/api/v1/admin/categories/{category_id}", headers=admin_headers, json={
        "status": "inactive",
    })
    assert category_deactivate.status_code == 200
    listed_categories = client.get("/api/v1/admin/categories", headers=admin_headers).get_json()["data"]
    assert next(item for item in listed_categories if item["id"] == category_id)["status"] == "inactive"

    enquiry_delete = client.delete(f"/api/v1/admin/enquiries/{enquiry_id}", headers=admin_headers)
    assert enquiry_delete.status_code == 200
    listed_enquiries = client.get("/api/v1/admin/enquiries", headers=admin_headers).get_json()["data"]
    assert all(item["id"] != enquiry_id for item in listed_enquiries)


def test_admin_sidebar_content_workflows_publish_about_clients_and_course_meetings(test_app):
    client = test_app.test_client()
    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}

    category_response = client.post("/api/v1/admin/categories", headers=headers, json={
        "name": "Training",
        "status": "active",
    })
    assert category_response.status_code == 201
    category_id = category_response.get_json()["data"]["id"]
    category_update = client.patch(f"/api/v1/admin/categories/{category_id}", headers=headers, json={
        "description": "Yoga training programmes",
    })
    assert category_update.status_code == 200

    course_response = client.post("/api/v1/admin/courses", headers=headers, json={
        "name": "Yoga Foundations",
        "category_id": category_id,
        "status": "published",
    })
    assert course_response.status_code == 201
    course_id = course_response.get_json()["data"]["id"]

    meeting_response = client.post("/api/v1/admin/content/course-meetings", headers=headers, json={
        "course_id": course_id,
        "title": "Weekly practice",
        "meeting_url": "https://example.com/meeting",
        "start_at": "2026-12-10T09:00:00Z",
        "end_at": "2026-12-10T10:00:00Z",
        "status": "active",
    })
    assert meeting_response.status_code == 201
    invalid_meeting = client.post("/api/v1/admin/content/course-meetings", headers=headers, json={
        "course_id": course_id,
        "title": "Invalid time",
        "meeting_url": "https://example.com/meeting",
        "start_at": "2026-12-10T10:00:00Z",
        "end_at": "2026-12-10T09:00:00Z",
    })
    assert invalid_meeting.status_code == 400

    about_category_response = client.post("/api/v1/admin/content/about-categories", headers=headers, json={
        "name": "Our story",
        "status": "published",
    })
    assert about_category_response.status_code == 201
    about_category_id = about_category_response.get_json()["data"]["id"]
    about_content_response = client.post("/api/v1/admin/content/about-content", headers=headers, json={
        "category_id": about_category_id,
        "title": "Our beginnings",
        "body": "A community built around yoga.",
        "status": "published",
    })
    assert about_content_response.status_code == 201
    public_about = client.get("/api/v1/public/about").get_json()["data"]
    assert public_about[0]["contents"][0]["title"] == "Our beginnings"

    client_response = client.post("/api/v1/admin/content/clients", headers=headers, json={
        "name": "Yoga Partner",
        "logo_path": "/img/clients/1.png",
        "status": "published",
    })
    assert client_response.status_code == 201
    public_clients = client.get("/api/v1/public/home").get_json()["data"]["clients"]
    assert public_clients[0]["name"] == "Yoga Partner"
    partner_response = client.post("/api/v1/admin/content/partners", headers=headers, json={
        "name": "Yoga Alliance",
        "logo_path": "/img/clients/2.png",
        "status": "published",
    })
    assert partner_response.status_code == 201
    public_partners = client.get("/api/v1/public/home").get_json()["data"]["partners"]
    assert public_partners[0]["name"] == "Yoga Alliance"

    with test_app.app_context():
        member_role = Role.query.filter_by(name="member").one()
        member = User(full_name="Enrolled Member", email="enrolled@example.com", role=member_role)
        member.set_password("MemberPassword123")
        db.session.add(member)
        db.session.flush()
        db.session.add(Enrolment(user_id=member.id, course_id=course_id, status="active"))
        db.session.commit()

    member_login = client.post("/api/v1/auth/login", json={
        "email": "enrolled@example.com",
        "password": "MemberPassword123",
    })
    member_headers = {"Authorization": f"Bearer {member_login.get_json()['access_token']}"}
    meetings = client.get(f"/api/v1/member/courses/{course_id}/meetings", headers=member_headers)
    assert meetings.status_code == 200
    assert meetings.get_json()["data"][0]["title"] == "Weekly practice"


def test_admin_can_edit_and_disable_tests_and_questions(test_app):
    client = test_app.test_client()
    login = client.post("/api/v1/auth/login", json={
        "email": "admin@example.com",
        "password": "TestPassword123",
    })
    headers = {"Authorization": f"Bearer {login.get_json()['access_token']}"}
    test_response = client.post("/api/v1/admin/tests", headers=headers, json={
        "name": "Yoga basics",
        "status": "draft",
    })
    test_id = test_response.get_json()["data"]["id"]
    question_response = client.post(f"/api/v1/admin/tests/{test_id}/questions", headers=headers, json={
        "question_text": "Which practice focuses on breath?",
        "option_a": "Asana",
        "option_b": "Pranayama",
        "correct_option": "B",
    })
    question_id = question_response.get_json()["data"]["id"]

    update_question = client.patch(
        f"/api/v1/admin/tests/{test_id}/questions/{question_id}",
        headers=headers,
        json={"question_text": "Which practice trains breath awareness?"},
    )
    assert update_question.status_code == 200
    updated_test = client.patch(f"/api/v1/admin/tests/{test_id}", headers=headers, json={
        "name": "Yoga foundations",
        "status": "published",
    })
    assert updated_test.status_code == 200
    disabled_question = client.delete(
        f"/api/v1/admin/tests/{test_id}/questions/{question_id}",
        headers=headers,
    )
    assert disabled_question.status_code == 200
    questions = client.get(f"/api/v1/admin/tests/{test_id}/questions", headers=headers)
    assert questions.get_json()["data"][0]["status"] == "inactive"


def test_member_can_resume_a_test_attempt_with_saved_answers(test_app):
    with test_app.app_context():
        test = OnlineTest(
            name="Yoga Foundations",
            duration_minutes=30,
            status="published",
        )
        db.session.add(test)
        db.session.flush()
        question = Question(
            test_id=test.id,
            question_text="Which practice focuses on breath?",
            option_a="Asana",
            option_b="Pranayama",
            correct_option="B",
            status="active",
        )
        db.session.add(question)
        db.session.commit()
        test_id, question_id = test.id, question.id

    client = test_app.test_client()
    registration = client.post("/api/v1/auth/register", json={
        "full_name": "Yoga Member",
        "email": "learner@example.com",
        "password": "LearnerPassword123",
    })
    headers = {"Authorization": f"Bearer {registration.get_json()['access_token']}"}

    started = client.post(f"/api/v1/member/tests/{test_id}/attempts", headers=headers)
    assert started.status_code == 201
    attempt_id = started.get_json()["attempt"]["id"]
    saved = client.put(
        f"/api/v1/member/attempts/{attempt_id}/answers/{question_id}",
        headers=headers,
        json={"selected_option": "B"},
    )
    assert saved.status_code == 200

    resumed = client.post(f"/api/v1/member/tests/{test_id}/attempts", headers=headers)
    assert resumed.status_code == 200
    resumed_data = resumed.get_json()
    assert resumed_data["resumed"] is True
    assert resumed_data["attempt"]["id"] == attempt_id
    assert resumed_data["answers"] == [{"question_id": question_id, "selected_option": "B"}]