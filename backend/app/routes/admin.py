from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import or_
from collections import Counter
from datetime import datetime, timezone
from ..extensions import db
from ..models import (Course, CourseCategory, CourseEnquiry, User, Role,
                      OnlineTest, TestQuestion, Teacher, Event, EventImage, Payment,
                      Testimonial, Slider, GalleryCategory, GalleryItem,
                      VideoCategory, Video, Download, PressArticle, Partner, Setting)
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
    data = request.get_json(silent=True) or {}
    if "status" in data:
        if data["status"] not in {"new", "contacted", "resolved", "closed"}: return error("Invalid enquiry status.")
        row.status = data["status"]
    if "admin_notes" in data: row.admin_notes = str(data["admin_notes"])[:5000]
    db.session.commit()
    return jsonify({"success": True, "message": "Enquiry updated."})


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
    row = CourseCategory(name=name, slug=slug, description=data.get("description"),
                         status=data.get("status", "active"))
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name, "slug": row.slug,
                    "status": row.status}}), 201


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
    if not user:
        return error("Member not found.", 404)
    return jsonify({"success": True, "data": {"id": user.id, "full_name": user.full_name,
                    "email": user.email, "phone": user.phone, "status": user.status,
                    "role": user.role.name}})


@bp.patch("/members/<int:user_id>")
@roles_required("admin")
def update_member(user_id):
    user = db.session.get(User, user_id)
    if not user:
        return error("Member not found.", 404)
    data = request.get_json(silent=True) or {}
    for field in ("full_name", "phone"):
        if field in data:
            setattr(user, field, str(data[field]).strip())
    if "status" in data:
        if data["status"] not in {"active", "disabled"}:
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
    if not str(data.get("name") or "").strip():
        return error("Test name is required.")
    try:
        row = OnlineTest(name=data["name"].strip(), description=data.get("description"),
                         total_questions=int(data.get("total_questions", 0)),
                         total_marks=money(data.get("total_marks", 0)),
                         pass_marks=money(data.get("pass_marks", 0)),
                         duration_minutes=int(data.get("duration_minutes", 30)),
                         status=data.get("status", "draft"))
    except (ValueError, TypeError):
        return error("Invalid test settings.")
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id, "name": row.name,
                    "status": row.status}}), 201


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
    try:
        row = TestQuestion(test_id=test.id, question_text=data["question_text"].strip(),
                           option_a=data["option_a"].strip(), option_b=data["option_b"].strip(),
                           option_c=(data.get("option_c") or "").strip() or None,
                           option_d=(data.get("option_d") or "").strip() or None,
                           correct_option=correct, positive_mark=money(data.get("positive_mark", 1)),
                           negative_mark=money(data.get("negative_mark", 0)),
                           status=data.get("status", "active"), sort_order=int(data.get("sort_order", 0)))
    except (ValueError, TypeError):
        return error("Invalid question marks or sort order.")
    db.session.add(row)
    db.session.commit()
    return jsonify({"success": True, "data": {"id": row.id}}), 201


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
    if "name" in data and not str(data["name"]).strip():
        return error("Name is required.")
    if "title" in data and not str(data["title"]).strip():
        return error("Title is required.")
    values = {field: data[field] for field in fields if field in data}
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
        for field in ("event_date", "published_at"):
            if field in values and values[field]:
                values[field] = datetime.fromisoformat(str(values[field]).replace("Z", "+00:00"))
    except ValueError:
        return error("Invalid date value.")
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
    for field in fields:
        if field in data:
            value = data[field]
            if field == "slug":
                value = slugify(value)
            elif field in {"event_date", "published_at"} and value:
                try:
                    value = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
                except ValueError:
                    return error("Invalid date value.")
            setattr(row, field, value)
    db.session.commit()
    return jsonify({"success": True, "message": "Record updated."})
