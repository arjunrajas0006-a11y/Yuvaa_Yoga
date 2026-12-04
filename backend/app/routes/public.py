from flask import Blueprint, request, jsonify
from email_validator import validate_email, EmailNotValidError
from ..extensions import db, limiter
from ..models import (Course, CourseCategory, CourseEnquiry, Teacher, Event,
                      Testimonial, Slider, GalleryCategory, GalleryItem,
                      VideoCategory, Video, Download, PressArticle, Client,
                      AboutCategory, AboutContent, Partner)
from ..utils import error

bp = Blueprint("public", __name__)

def course_json(c):
    return {"id": c.id, "name": c.name, "slug": c.slug, "code": c.code, "short_description": c.short_description,
            "description": c.description, "final_price": str(c.final_price), "actual_price": str(c.actual_price),
            "image_path": c.image_path, "category": c.category.name if c.category else None, "lessons": c.lessons,
            "language": c.language, "certificate": c.certificate}


def course_detail_json(course):
    data = course_json(course)
    data.update({
        "skill_level": course.skill_level,
        "syllabus": course.syllabus,
        "video_url": course.video_url,
        "inclusions": course.inclusions,
    })
    return data

@bp.get("/home")
def home():
    courses = Course.query.filter_by(status="published").order_by(Course.sort_order.asc()).limit(6).all()
    categories = CourseCategory.query.filter_by(status="active").order_by(CourseCategory.name.asc()).all()
    sliders = Slider.query.filter_by(status="published").order_by(Slider.sort_order.asc()).all()
    teachers = Teacher.query.filter_by(status="active").order_by(Teacher.sort_order.asc()).limit(6).all()
    events = Event.query.filter_by(status="published").order_by(Event.event_date.asc()).limit(6).all()
    testimonials = Testimonial.query.filter_by(status="published").order_by(Testimonial.sort_order.asc()).limit(6).all()
    clients = Client.query.filter_by(status="published").order_by(Client.sort_order.asc()).all()
    partners = Partner.query.filter_by(status="published").order_by(Partner.sort_order.asc()).all()
    return jsonify({"success": True, "data": {"featured_courses": [course_json(c) for c in courses],
                    "course_categories": [{"id": x.id, "name": x.name, "slug": x.slug} for x in categories],
                    "sliders": [{"id": x.id, "title": x.title, "text1": x.text1, "text2": x.text2,
                                 "image_path": x.image_path, "page_link": x.page_link} for x in sliders],
                    "teachers": [{"id": x.id, "name": x.name, "slug": x.slug, "designation": x.designation,
                                  "short_description": x.short_description, "image_path": x.image_path} for x in teachers],
                    "events": [{"id": x.id, "name": x.name, "slug": x.slug, "description": x.description,
                                "event_date": x.event_date.isoformat() if x.event_date else None} for x in events],
                    "testimonials": [{"id": x.id, "name": x.name, "role": x.role, "content": x.content,
                                      "image_path": x.image_path} for x in testimonials],
                    "clients": [{"id": x.id, "name": x.name, "logo_path": x.logo_path,
                                 "website_url": x.website_url} for x in clients],
                    "partners": [{"id": x.id, "name": x.name, "logo_path": x.logo_path,
                                  "website_url": x.website_url} for x in partners]}})


@bp.get("/about")
def about():
    categories = AboutCategory.query.filter_by(status="published").order_by(
        AboutCategory.sort_order.asc(), AboutCategory.id.asc(),
    ).all()
    data = []
    for category in categories:
        contents = AboutContent.query.filter_by(
            category_id=category.id, status="published",
        ).order_by(AboutContent.sort_order.asc(), AboutContent.id.asc()).all()
        data.append({
            "id": category.id,
            "name": category.name,
            "description": category.description,
            "contents": [{
                "id": content.id,
                "title": content.title,
                "body": content.body,
                "image_path": content.image_path,
            } for content in contents],
        })
    return jsonify({"success": True, "data": data})

@bp.get("/teachers")
def teachers():
    rows = Teacher.query.filter_by(status="active").order_by(Teacher.sort_order.asc()).all()
    return jsonify({"success": True, "data": [{"id": x.id, "name": x.name, "slug": x.slug,
                    "designation": x.designation, "about": x.about, "experience": x.experience,
                    "expertise": x.expertise, "education": x.education, "image_path": x.image_path} for x in rows]})

@bp.get("/events")
def events():
    rows = Event.query.filter_by(status="published").order_by(Event.event_date.asc()).all()
    return jsonify({"success": True, "data": [{"id": x.id, "name": x.name, "slug": x.slug,
                    "description": x.description, "event_date": x.event_date.isoformat() if x.event_date else None,
                    "images": [i.image_path for i in x.images]} for x in rows]})

@bp.get("/gallery")
def gallery():
    categories = GalleryCategory.query.filter_by(status="published").order_by(GalleryCategory.sort_order.asc()).all()
    return jsonify({"success": True, "data": [{"id": c.id, "name": c.name, "slug": c.slug,
                    "items": [{"id": i.id, "title": i.title, "image_path": i.image_path}
                              for i in GalleryItem.query.filter_by(category_id=c.id, status="published").order_by(GalleryItem.sort_order.asc()).all()]}
                    for c in categories]})

@bp.get("/videos")
def videos():
    rows = Video.query.filter_by(status="published").order_by(Video.sort_order.asc()).all()
    return jsonify({"success": True, "data": [{"id": x.id, "title": x.title, "youtube_url": x.youtube_url,
                    "thumbnail": x.thumbnail, "category": x.category.name if x.category else None} for x in rows]})

@bp.get("/downloads")
def downloads():
    rows = Download.query.filter_by(status="published").order_by(Download.sort_order.asc()).all()
    return jsonify({"success": True, "data": [{"id": x.id, "name": x.name, "description": x.description,
                    "file_key": x.file_key} for x in rows]})

@bp.get("/articles")
def articles():
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 12, type=int), 1), 50)
    pagination = PressArticle.query.filter_by(status="published").order_by(PressArticle.published_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False)
    return jsonify({"success": True, "data": [{"id": x.id, "title": x.title, "slug": x.slug,
                    "body": x.body, "image": x.image,
                    "published_at": x.published_at.isoformat() if x.published_at else None} for x in pagination.items],
                    "pagination": {"page": page, "per_page": per_page, "total": pagination.total, "pages": pagination.pages}})

@bp.get("/courses")
def courses():
    page = max(request.args.get("page", 1, type=int), 1)
    per_page = min(max(request.args.get("per_page", 12, type=int), 1), 50)
    query = Course.query.filter_by(status="published")
    search = (request.args.get("search") or "").strip()
    if search:
        query = query.filter(Course.name.ilike(f"%{search}%"))
    pagination = query.order_by(Course.sort_order.asc(), Course.id.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return jsonify({"success": True, "data": [course_json(c) for c in pagination.items],
                    "pagination": {"page": page, "per_page": per_page, "total": pagination.total, "pages": pagination.pages}})

@bp.get("/courses/<slug>")
def course_detail(slug):
    course = Course.query.filter_by(slug=slug, status="published").first()
    if not course:
        return error("Course not found.", 404)
    return jsonify({"success": True, "data": course_detail_json(course)})

@bp.post("/course-enquiries")
@limiter.limit("10 per hour")
def course_enquiry():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide enquiry details.")
    name, email = data.get("name"), data.get("email")
    phone, message = data.get("phone", ""), data.get("message", "")
    if not isinstance(name, str) or not isinstance(email, str) or not isinstance(phone, str) or not isinstance(message, str):
        return error("Name, email, phone and message must be text values.")
    name, email, phone, message = name.strip(), email.strip(), phone.strip(), message.strip()
    if not name or not email:
        return error("Name and email are required.")
    if len(name) > 160 or len(email) > 190 or len(phone) > 30 or len(message) > 5000:
        return error("Name, phone or message exceeds the allowed length.")
    try:
        email = validate_email(email, check_deliverability=False).normalized
    except EmailNotValidError:
        return error("Enter a valid email address.")
    course = None
    course_id = data.get("course_id")
    if course_id not in (None, ""):
        if isinstance(course_id, bool) or not (
            isinstance(course_id, int)
            or isinstance(course_id, str) and course_id.isdecimal()
        ):
            return error("Selected course is invalid.")
        course_id = int(course_id)
        course = db.session.get(Course, course_id)
        if not course or course.status != "published":
            return error("Selected course is not available.", 404)
    enquiry = CourseEnquiry(course=course, name=name, email=email, phone=phone, message=message)
    db.session.add(enquiry)
    db.session.commit()
    return jsonify({"success": True, "message": "Enquiry received.", "id": enquiry.id}), 201

@bp.post("/contact-enquiries")
@limiter.limit("10 per hour")
def contact_enquiry():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide contact details.")
    name, email, message = data.get("name"), data.get("email"), data.get("message")
    phone = data.get("phone", "")
    if not all(isinstance(value, str) for value in (name, email, message, phone)):
        return error("Name, email, phone and message must be text values.")
    name, email, message, phone = name.strip(), email.strip(), message.strip(), phone.strip()
    if not name or not email or not message:
        return error("Name, email and message are required.")
    if len(name) > 160 or len(email) > 190 or len(phone) > 30 or len(message) > 5000:
        return error("Name, phone or message exceeds the allowed length.")
    try:
        email = validate_email(email, check_deliverability=False).normalized
    except EmailNotValidError:
        return error("Enter a valid email address.")
    enquiry = CourseEnquiry(name=name, email=email, phone=phone, message=message,
                            enquiry_type="contact")
    db.session.add(enquiry)
    db.session.commit()
    return jsonify({"success": True, "message": "Message received.", "id": enquiry.id}), 201
