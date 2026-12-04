from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import or_
from collections import Counter
from datetime import datetime, timezone
from ..extensions import db
from ..models import (Course, CourseCategory, CourseEnquiry, User, Role,
                      OnlineTest, TestQuestion, Teacher, Event, EventImage, Payment,
                      Testimonial, Slider, GalleryCategory, GalleryItem,
                      VideoCategory, Video, Download, PressArticle, Partner, Client,
                      CourseMeeting, AboutCategory, AboutContent, Setting)
from ..security import roles_required
from ..utils import error, slugify, money

bp = Blueprint("admin", __name__)

def serialize_course(c):
    return {"id": c.id, "name": c.name, "slug": c.slug, "code": c.code, "category_id": c.category_id,
            "short_description": c.short_description, "description": c.description,
            "actual_price": str(c.actual_price), "final_price": str(c.final_price),
            "image_path": c.image_path, "status": c.status, "sort_order": c.sort_order,
            "syllabus": c.syllabus, "video_url": c.video_url, "inclusions": c.inclusions,
            "lessons": c.lessons, "skill_level": c.skill_level, "certificate": c.certificate,
            "language": c.language}


def meeting_times_are_ordered(start_at, end_at):
    if not start_at or not end_at:
        return True
    if start_at.tzinfo is None:
        start_at = start_at.replace(tzinfo=timezone.utc)
    if end_at.tzinfo is None:
        end_at = end_at.replace(tzinfo=timezone.utc)
    return end_at > start_at


@bp.get("/dashboard")
@roles_required("admin")
def dashboard():
    now = datetime.now(timezone.utc)
    current_month_index = now.year * 12 + now.month - 1
    month_starts = []
    for offset in range(11, -1, -1):
        year, month_index = divmod(current_month_index - offset, 12)
        month = month_index + 1
        month_starts.append(datetime(year, month, 1, tzinfo=timezone.utc))
    first_month = month_starts[0]
    next_month = datetime(now.year + (now.month == 12), now.month % 12 + 1, 1, tzinfo=timezone.utc)
    enquiry_dates = db.session.query(CourseEnquiry.created_at).filter(
        CourseEnquiry.created_at >= first_month,
        CourseEnquiry.created_at < next_month,
    ).all()
    enquiries_by_month = Counter(
        (created_at.year, created_at.month)
        for (created_at,) in enquiry_dates
        if created_at is not None
    )
    first_year = now.year - 4
    members_by_year = Counter(
        created_at.year
        for (created_at,) in db.session.query(User.created_at)
        .join(Role)
        .filter(
            Role.name == "member",
            User.created_at >= datetime(first_year, 1, 1, tzinfo=timezone.utc),
            User.created_at < datetime(now.year + 1, 1, 1, tzinfo=timezone.utc),
        ).all()
        if created_at is not None
    )
    payment_rows = db.session.query(
        Payment, User.full_name, Course.name,
    ).join(User, Payment.user_id == User.id).join(
        Course, Payment.course_id == Course.id,
    ).order_by(Payment.created_at.desc(), Payment.id.desc()).limit(8).all()
    return jsonify({"success": True, "data": {
        "members": User.query.join(Role).filter(Role.name == "member").count(),
        "courses": Course.query.count(),
        "new_enquiries": CourseEnquiry.query.filter_by(status="new").count(),
        "published_courses": Course.query.filter_by(status="published").count(),
        "published_events": Event.query.filter_by(status="published").count(),
        "active_teachers": Teacher.query.filter_by(status="active").count(),
        "monthly_enquiries": [
            {"label": month.strftime("%b"), "count": enquiries_by_month.get((month.year, month.month), 0)}
            for month in month_starts
        ],
        "yearly_members": [
            {"label": str(year), "count": members_by_year.get(year, 0)}
            for year in range(first_year, now.year + 1)
        ],
        "recent_payments": [
            {
                "id": payment.id,
                "billing_name": name,
                "course": course_name,
                "amount": str(payment.amount),
                "currency": payment.currency,
                "provider": payment.provider,
                "status": payment.status,
                "created_at": payment.created_at.isoformat() if payment.created_at else None,
            }
            for payment, name, course_name in payment_rows
        ],
    }})

@bp.route("/courses", methods=["GET", "POST"])
@roles_required("admin")
def courses():
    if request.method == "GET":
        rows = Course.query.order_by(Course.id.desc()).limit(100).all()
        return jsonify({"success": True, "data": [serialize_course(c) for c in rows]})
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    if not name:
        return error("Course name is required.")
    slug = str(data.get("slug") or slugify(name)).strip()
    if Course.query.filter_by(slug=slug).first():
        return error("Course slug already exists.", 409)
    try:
        category_id = int(data["category_id"]) if data.get("category_id") not in (None, "") else None
        lessons = int(data.get("lessons", 0))
        sort_order = int(data.get("sort_order", 0))
        if lessons < 0 or sort_order < 0: raise ValueError
        certificate = data.get("certificate", False)
        if not isinstance(certificate, bool):
            raise ValueError
        course = Course(name=name, slug=slug, code=data.get("code"), category_id=category_id,
                        short_description=data.get("short_description"), description=data.get("description"),
                        actual_price=money(data.get("actual_price")), final_price=money(data.get("final_price")),
                        image_path=data.get("image_path"), status=data.get("status", "draft"),
                        sort_order=sort_order, syllabus=data.get("syllabus"), video_url=data.get("video_url"),
                        inclusions=data.get("inclusions"), lessons=lessons, skill_level=data.get("skill_level"),
                        certificate=certificate, language=data.get("language") or "English")
    except (ValueError, TypeError):
        return error("Invalid category, price, lesson count, or sort order.")
    if category_id is not None and not db.session.get(CourseCategory, category_id):
        return error("Course category not found.")
    course.category_id = category_id
    if not isinstance(course.status, str) or course.status not in {"draft", "published", "disabled"}:
        return error("Invalid course status.")
    db.session.add(course)
    db.session.commit()
    return jsonify({"success": True, "data": serialize_course(course)}), 201

@bp.get("/courses/<int:course_id>")
@roles_required("admin")
def get_course(course_id):
    course = db.session.get(Course, course_id)
    if not course: return error("Course not found.", 404)
    return jsonify({"success": True, "data": serialize_course(course)})

@bp.patch("/courses/<int:course_id>")
@roles_required("admin")
def update_course(course_id):
    course = db.session.get(Course, course_id)
    if not course: return error("Course not found.", 404)
    data = request.get_json(silent=True) or {}
    updates = {}
    for field in ("code", "short_description", "description", "image_path", "syllabus",
                  "video_url", "inclusions", "skill_level", "language"):
        if field in data: updates[field] = data[field]
    if "name" in data:
        name = str(data["name"]).strip()
        if not name: return error("Course name is required.")
        updates["name"] = name
    if "slug" in data:
        updates["slug"] = slugify(str(data["slug"] or data.get("name") or course.name))
    if "category_id" in data:
        try:
            category_id = int(data["category_id"]) if data["category_id"] not in (None, "") else None
        except (ValueError, TypeError):
            return error("Invalid course category.")
        if category_id is not None and not db.session.get(CourseCategory, category_id):
            return error("Course category not found.")
        updates["category_id"] = category_id
    try:
        for field in ("actual_price", "final_price"):
            if field in data: updates[field] = money(data[field])
        for field in ("lessons", "sort_order"):
            if field in data:
                if isinstance(data[field], bool): raise ValueError
                value = int(data[field])
                if value < 0: raise ValueError
                updates[field] = value
    except (ValueError, TypeError):
        return error("Invalid price, lesson count, or sort order.")
    if "certificate" in data:
        if not isinstance(data["certificate"], bool):
            return error("Certificate must be a boolean value.")
        updates["certificate"] = data["certificate"]
    status = data.get("status", course.status)
    if not isinstance(status, str) or status not in {"draft", "published", "disabled"}:
        return error("Invalid course status.")
    if "status" in data: updates["status"] = status
    slug = updates.get("slug", course.slug)
    if Course.query.filter(Course.slug == slug, Course.id != course.id).first():
        return error("Course slug already exists.", 409)
    for field, value in updates.items():
        setattr(course, field, value)
    db.session.commit()
    return jsonify({"success": True, "data": serialize_course(course)})

@bp.delete("/courses/<int:course_id>")
@roles_required("admin")
def delete_course(course_id):
    course = db.session.get(Course, course_id)
    if not course: return error("Course not found.", 404)
    course.status = "disabled"  # soft delete; preserve records and relationships
    db.session.commit()
    return jsonify({"success": True, "message": "Course disabled."})

@bp.get("/enquiries")
@roles_required("admin")
def enquiries():
    rows = CourseEnquiry.query.order_by(CourseEnquiry.id.desc()).limit(200).all()
    return jsonify({"success": True, "data": [{"id": x.id, "name": x.name, "email": x.email, "phone": x.phone,
                    "message": x.message, "type": x.enquiry_type, "status": x.status,
                    "admin_notes": x.admin_notes, "course": x.course.name if x.course else None} for x in rows]})

@bp.patch("/enquiries/<int:enquiry_id>")
@roles_required("admin")
def update_enquiry(enquiry_id):
    row = db.session.get(CourseEnquiry, enquiry_id)
    if not row: return error("Enquiry not found.", 404)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide enquiry updates.")
    if "status" in data:
        if not isinstance(data["status"], str) or data["status"] not in {"new", "contacted", "resolved", "closed"}:
            return error("Invalid enquiry status.")
        row.status = data["status"]
    if "admin_notes" in data:
        if not isinstance(data["admin_notes"], str):
            return error("Admin notes must be text.")
        row.admin_notes = data["admin_notes"][:5000]
    db.session.commit()
    return jsonify({"success": True, "message": "Enquiry updated."})


@bp.delete("/enquiries/<int:enquiry_id>")
@roles_required("admin")
def delete_enquiry(enquiry_id):
    row = db.session.get(CourseEnquiry, enquiry_id)
    if not row:
        return error("Enquiry not found.", 404)
    db.session.delete(row)
    db.session.commit()
    return jsonify({"success": True, "message": "Enquiry deleted."})


@bp.get("/categories")
@roles_required("admin")
def categories():
    rows = CourseCategory.query.order_by(CourseCategory.name.asc()).all()
    return jsonify({"success": True, "data": [{"id": x.id, "name": x.name, "slug": x.slug,
                    "description": x.description, "status": x.status} for x in rows]})


@bp.post("/categories")
@roles_required("admin")
def create_category():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    if not name:
        return error("Category name is required.")
    slug = slugify(data.get("slug") or name)
    if CourseCategory.query.filter_by(slug=slug).first():
        return error("Category slug already exists.", 409)
    status = data.get("status", "active")
    if not isinstance(status, str) or status not in {"active", "inactive"}:
        return error("Invalid category status.")
    row = CourseCategory(name=name, slug=slug, description=data.get("description"),
                         status=status)
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name, "slug": row.slug,
                    "status": row.status}}), 201


@bp.patch("/categories/<int:category_id>")
@roles_required("admin")
def update_category(category_id):
    row = db.session.get(CourseCategory, category_id)
    if not row:
        return error("Course category not found.", 404)
    data = request.get_json(silent=True) or {}
    if "name" in data:
        name = str(data["name"] or "").strip()
        if not name:
            return error("Category name is required.")
        row.name = name
    if "slug" in data:
        slug = slugify(data["slug"] or data.get("name") or row.name)
        if CourseCategory.query.filter(CourseCategory.slug == slug, CourseCategory.id != row.id).first():
            return error("Category slug already exists.", 409)
        row.slug = slug
    if "description" in data:
        row.description = data["description"]
    if "status" in data:
        if not isinstance(data["status"], str) or data["status"] not in {"active", "inactive"}:
            return error("Invalid category status.")
        row.status = data["status"]
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name, "slug": row.slug,
                    "description": row.description, "status": row.status}})


@bp.get("/members")
@roles_required("admin")
def members():
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 20, type=int), 1), 100)
    search = (request.args.get("search") or "").strip()
    query = User.query.join(Role).filter(Role.name == "member")
    if search:
        query = query.filter(or_(User.full_name.ilike(f"%{search}%"),
                                 User.email.ilike(f"%{search}%")))
    pagination = query.order_by(User.id.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"success": True, "data": [{"id": u.id, "full_name": u.full_name, "email": u.email,
                    "phone": u.phone, "status": u.status, "created_at": u.created_at.isoformat()}
                    for u in pagination.items],
                    "pagination": {"page": page, "per_page": per_page, "total": pagination.total,
                                   "pages": pagination.pages}})


@bp.get("/members/<int:user_id>")
@roles_required("admin")
def get_member(user_id):
    user = db.session.get(User, user_id)
    if not user or user.role.name != "member":
        return error("Member not found.", 404)
    return jsonify({"success": True, "data": {"id": user.id, "full_name": user.full_name,
                    "email": user.email, "phone": user.phone, "status": user.status,
                    "role": user.role.name}})


@bp.patch("/members/<int:user_id>")
@roles_required("admin")
def update_member(user_id):
    user = db.session.get(User, user_id)
    if not user or user.role.name != "member":
        return error("Member not found.", 404)
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide member updates.")
    for field in ("full_name", "phone"):
        if field in data:
            value = data[field]
            if not isinstance(value, str):
                return error(f"{field.replace('_', ' ').capitalize()} must be text.")
            value = value.strip()
            if (field == "full_name" and not value) or len(value) > (160 if field == "full_name" else 30):
                return error(f"Invalid {field.replace('_', ' ')}.")
            setattr(user, field, value or None)
    if "status" in data:
        if not isinstance(data["status"], str) or data["status"] not in {"active", "disabled"}:
            return error("Invalid member status.")
        user.status = data["status"]
    db.session.commit()
    return jsonify({"success": True, "message": "Member updated."})


@bp.route("/tests", methods=["GET", "POST"])
@roles_required("admin")
def tests():
    if request.method == "GET":
        rows = OnlineTest.query.order_by(OnlineTest.id.desc()).all()
        return jsonify({"success": True, "data": [{"id": x.id, "name": x.name,
                        "description": x.description, "total_questions": x.total_questions,
                        "total_marks": str(x.total_marks), "pass_marks": str(x.pass_marks),
                        "duration_minutes": x.duration_minutes, "status": x.status} for x in rows]})
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    if not name:
        return error("Test name is required.")
    try:
        row = OnlineTest(name=name, description=data.get("description"),
                         total_questions=int(data.get("total_questions", 0)),
                         total_marks=money(data.get("total_marks", 0)),
                         pass_marks=money(data.get("pass_marks", 0)),
                         duration_minutes=int(data.get("duration_minutes", 30)),
                         status=data.get("status", "draft"))
    except (ValueError, TypeError):
        return error("Invalid test settings.")
    if row.total_questions < 0 or row.total_marks < 0 or row.pass_marks < 0 or row.duration_minutes <= 0:
        return error("Invalid test settings.")
    if not isinstance(row.status, str) or row.status not in {"draft", "published", "disabled"}:
        return error("Invalid test status.")
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name,
                    "status": row.status}}), 201


@bp.patch("/tests/<int:test_id>")
@roles_required("admin")
def update_test(test_id):
    row = db.session.get(OnlineTest, test_id)
    if not row:
        return error("Test not found.", 404)
    data = request.get_json(silent=True) or {}
    if "name" in data:
        name = str(data["name"] or "").strip()
        if not name:
            return error("Test name is required.")
        row.name = name
    if "description" in data:
        row.description = data["description"]
    try:
        for field in ("total_questions", "duration_minutes"):
            if field in data:
                value = int(data[field])
                if value < 0 or (field == "duration_minutes" and value == 0):
                    raise ValueError
                setattr(row, field, value)
        for field in ("total_marks", "pass_marks"):
            if field in data:
                setattr(row, field, money(data[field]))
    except (ValueError, TypeError):
        return error("Invalid test settings.")
    if "status" in data:
        if not isinstance(data["status"], str) or data["status"] not in {"draft", "published", "disabled"}:
            return error("Invalid test status.")
        row.status = data["status"]
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name,
                    "status": row.status}})


@bp.delete("/tests/<int:test_id>")
@roles_required("admin")
def disable_test(test_id):
    row = db.session.get(OnlineTest, test_id)
    if not row:
        return error("Test not found.", 404)
    row.status = "disabled"
    db.session.commit()
    return jsonify({"success": True, "message": "Test disabled."})


@bp.route("/tests/<int:test_id>/questions", methods=["GET", "POST"])
@roles_required("admin")
def test_questions(test_id):
    test = db.session.get(OnlineTest, test_id)
    if not test:
        return error("Test not found.", 404)
    if request.method == "GET":
        rows = TestQuestion.query.filter_by(test_id=test.id).order_by(TestQuestion.sort_order.asc()).all()
        return jsonify({"success": True, "data": [{"id": x.id, "question_text": x.question_text,
                        "option_a": x.option_a, "option_b": x.option_b, "option_c": x.option_c,
                        "option_d": x.option_d, "correct_option": x.correct_option,
                        "positive_mark": str(x.positive_mark), "negative_mark": str(x.negative_mark),
                        "status": x.status, "sort_order": x.sort_order} for x in rows]})
    data = request.get_json(silent=True) or {}
    required = ("question_text", "option_a", "option_b", "correct_option")
    if any(not str(data.get(k) or "").strip() for k in required):
        return error("Question text, first two options and correct option are required.")
    correct = str(data["correct_option"]).upper()
    if correct not in {"A", "B", "C", "D"}:
        return error("correct_option must be A, B, C or D.")
    status = data.get("status", "active")
    if not isinstance(status, str) or status not in {"active", "inactive"}:
        return error("Invalid question status.")
    try:
        sort_order = int(data.get("sort_order", 0))
        if sort_order < 0:
            raise ValueError
        row = TestQuestion(test_id=test.id, question_text=data["question_text"].strip(),
                           option_a=data["option_a"].strip(), option_b=data["option_b"].strip(),
                           option_c=(data.get("option_c") or "").strip() or None,
                           option_d=(data.get("option_d") or "").strip() or None,
                           correct_option=correct, positive_mark=money(data.get("positive_mark", 1)),
                           negative_mark=money(data.get("negative_mark", 0)),
                           status=status, sort_order=sort_order)
    except (ValueError, TypeError):
        return error("Invalid question marks or sort order.")
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id}}), 201


@bp.patch("/tests/<int:test_id>/questions/<int:question_id>")
@roles_required("admin")
def update_test_question(test_id, question_id):
    row = db.session.get(TestQuestion, question_id)
    if not row or row.test_id != test_id:
        return error("Question not found.", 404)
    data = request.get_json(silent=True) or {}
    for field in ("question_text", "option_a", "option_b", "option_c", "option_d"):
        if field in data:
            value = str(data[field] or "").strip()
            if field in {"question_text", "option_a", "option_b"} and not value:
                return error("Question text and the first two options are required.")
            if field in {"option_c", "option_d"}:
                value = value or None
            setattr(row, field, value)
    if "correct_option" in data:
        correct_option = str(data["correct_option"]).upper()
        if correct_option not in {"A", "B", "C", "D"}:
            return error("correct_option must be A, B, C or D.")
        row.correct_option = correct_option
    try:
        for field in ("positive_mark", "negative_mark"):
            if field in data:
                setattr(row, field, money(data[field]))
        if "sort_order" in data:
            row.sort_order = int(data["sort_order"])
            if row.sort_order < 0:
                raise ValueError
    except (ValueError, TypeError):
        return error("Invalid question marks or sort order.")
    if "status" in data:
        if not isinstance(data["status"], str) or data["status"] not in {"active", "inactive"}:
            return error("Invalid question status.")
        row.status = data["status"]
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id}})


@bp.delete("/tests/<int:test_id>/questions/<int:question_id>")
@roles_required("admin")
def disable_test_question(test_id, question_id):
    row = db.session.get(TestQuestion, question_id)
    if not row or row.test_id != test_id:
        return error("Question not found.", 404)
    row.status = "inactive"
    db.session.commit()
    return jsonify({"success": True, "message": "Question disabled."})


CONTENT_MODELS = {
    "teachers": (Teacher, ("name", "slug", "designation", "short_description", "about", "experience",
                           "expertise", "education", "mobile", "email", "social_links", "image_path",
                           "status", "sort_order")),
    "events": (Event, ("name", "slug", "description", "event_date", "status", "sort_order")),
    "testimonials": (Testimonial, ("name", "role", "content", "image_path", "status", "sort_order")),
    "sliders": (Slider, ("title", "text1", "text2", "image_path", "page_link", "status", "sort_order")),
    "gallery-categories": (GalleryCategory, ("name", "slug", "status", "sort_order")),
    "gallery-items": (GalleryItem, ("category_id", "title", "image_path", "status", "sort_order")),
    "video-categories": (VideoCategory, ("name", "slug", "status", "sort_order")),
    "videos": (Video, ("category_id", "title", "youtube_url", "thumbnail", "status", "sort_order")),
    "downloads": (Download, ("name", "description", "file_key", "status", "sort_order")),
    "articles": (PressArticle, ("title", "slug", "body", "image", "published_at", "status", "sort_order")),
    "partners": (Partner, ("name", "logo_path", "website_url", "status", "sort_order")),
    "clients": (Client, ("name", "logo_path", "website_url", "status", "sort_order")),
    "course-meetings": (CourseMeeting, ("course_id", "title", "meeting_url", "start_at", "end_at",
                                        "access_notes", "status")),
    "about-categories": (AboutCategory, ("name", "slug", "description", "status", "sort_order")),
    "about-content": (AboutContent, ("category_id", "title", "body", "image_path", "status", "sort_order")),
}

CONTENT_REQUIRED_FIELDS = {
    "clients": ("name", "logo_path"),
    "course-meetings": ("course_id", "title", "meeting_url"),
    "about-categories": ("name",),
    "about-content": ("category_id", "title"),
}

CONTENT_FOREIGN_KEYS = {
    "course-meetings": {"course_id": Course},
    "gallery-items": {"category_id": GalleryCategory},
    "videos": {"category_id": VideoCategory},
    "about-content": {"category_id": AboutCategory},
}

CONTENT_STATUS_OPTIONS = {
    "teachers": {"active", "inactive", "disabled"},
    "course-meetings": {"active", "inactive", "disabled"},
    "events": {"draft", "published", "disabled"},
    "testimonials": {"draft", "published", "disabled"},
    "sliders": {"draft", "published", "disabled"},
    "gallery-categories": {"draft", "published", "disabled"},
    "gallery-items": {"draft", "published", "disabled"},
    "video-categories": {"draft", "published", "disabled"},
    "videos": {"draft", "published", "disabled"},
    "downloads": {"draft", "published", "disabled"},
    "articles": {"draft", "published", "disabled"},
    "partners": {"draft", "published", "disabled"},
    "clients": {"draft", "published", "disabled"},
    "about-categories": {"draft", "published", "disabled"},
    "about-content": {"draft", "published", "disabled"},
}


@bp.route("/content/<resource>", methods=["GET", "POST"])
@roles_required("admin")
def content_list(resource):
    if resource not in CONTENT_MODELS:
        return error("Unknown content resource.", 404)
    model, fields = CONTENT_MODELS[resource]
    if request.method == "GET":
        rows = model.query.order_by(model.id.desc()).limit(200).all()
        data = []
        for row in rows:
            item = {"id": row.id}
            for field in fields:
                if hasattr(row, field):
                    value = getattr(row, field)
                    item[field] = value.isoformat() if hasattr(value, "isoformat") else str(value) if value is not None and not isinstance(value, (str, int, bool)) else value
            data.append(item)
        return jsonify({"success": True, "data": data})
    data = request.get_json(silent=True) or {}
    missing = [field for field in CONTENT_REQUIRED_FIELDS.get(resource, ()) if not data.get(field)]
    if missing:
        return error(f"{', '.join(missing).replace('_', ' ').capitalize()} is required.")
    if "name" in data and not str(data["name"]).strip():
        return error("Name is required.")
    if "title" in data and not str(data["title"]).strip():
        return error("Title is required.")
    values = {field: data[field] for field in fields if field in data}
    if "status" in values and (
        not isinstance(values["status"], str) or values["status"] not in CONTENT_STATUS_OPTIONS[resource]
    ):
        return error("Invalid content status.")
    for field, related_model in CONTENT_FOREIGN_KEYS.get(resource, {}).items():
        if values.get(field) is not None and not db.session.get(related_model, values[field]):
            return error(f"Related {field.replace('_id', '').replace('_', ' ')} not found.")
    if "slug" in values:
        values["slug"] = slugify(values["slug"])
    if hasattr(model, "slug"):
        if not values.get("slug"):
            values["slug"] = slugify(data.get("name") or data.get("title") or "")
        if not values["slug"]:
            return error("A name or title is required to generate a slug.")
        if model.query.filter_by(slug=values["slug"]).first():
            return error("A record with this slug already exists.", 409)
    try:
        for field in ("event_date", "published_at", "start_at", "end_at"):
            if field in values and values[field]:
                values[field] = datetime.fromisoformat(str(values[field]).replace("Z", "+00:00"))
    except ValueError:
        return error("Invalid date value.")
    if resource == "course-meetings":
        start_at = values.get("start_at")
        end_at = values.get("end_at")
        if not meeting_times_are_ordered(start_at, end_at):
            return error("Meeting end time must be after its start time.")
    try:
        row = model(**values)
    except (TypeError, ValueError):
        return error("Invalid content data.")
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id}}), 201


@bp.route("/content/<resource>/<int:row_id>", methods=["PATCH", "DELETE"])
@roles_required("admin")
def content_detail(resource, row_id):
    if resource not in CONTENT_MODELS:
        return error("Unknown content resource.", 404)
    model, fields = CONTENT_MODELS[resource]
    row = db.session.get(model, row_id)
    if not row:
        return error("Record not found.", 404)
    if request.method == "DELETE":
        if hasattr(row, "status"):
            row.status = "disabled"
            db.session.commit()
        else:
            db.session.delete(row)
            db.session.commit()
        return jsonify({"success": True, "message": "Record disabled."})
    data = request.get_json(silent=True) or {}
    missing = [field for field in CONTENT_REQUIRED_FIELDS.get(resource, ()) if field in data and not data[field]]
    if missing:
        return error(f"{', '.join(missing).replace('_', ' ').capitalize()} is required.")
    for field in fields:
        if field in data:
            value = data[field]
            if field == "status" and (
                not isinstance(value, str) or value not in CONTENT_STATUS_OPTIONS[resource]
            ):
                return error("Invalid content status.")
            if field == "slug":
                value = slugify(value or getattr(row, "name", getattr(row, "title", "")))
                if model.query.filter(model.slug == value, model.id != row.id).first():
                    return error("A record with this slug already exists.", 409)
            elif field in {"event_date", "published_at", "start_at", "end_at"} and value:
                try:
                    value = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
                except ValueError:
                    return error("Invalid date value.")
            if field in CONTENT_FOREIGN_KEYS.get(resource, {}) and value is not None:
                related_model = CONTENT_FOREIGN_KEYS[resource][field]
                if not db.session.get(related_model, value):
                    return error(f"Related {field.replace('_id', '').replace('_', ' ')} not found.")
            setattr(row, field, value)
    if resource == "course-meetings":
        start_at = row.start_at
        end_at = row.end_at
        if not meeting_times_are_ordered(start_at, end_at):
            return error("Meeting end time must be after its start time.")
    db.session.commit()
    return jsonify({"success": True, "message": "Record updated."})
