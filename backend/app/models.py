from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash
from .extensions import db

user_roles = db.Table(
    "user_roles",
    db.Column("user_id", db.Integer, db.ForeignKey("users.id"), primary_key=True),
    db.Column("role_id", db.Integer, db.ForeignKey("roles.id"), primary_key=True),
)

class TimestampMixin:
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), onupdate=lambda: datetime.now(timezone.utc))

class Role(db.Model):
    __tablename__ = "roles"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(40), unique=True, nullable=False)

class User(TimestampMixin, db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(160), nullable=False)
    email = db.Column(db.String(190), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(30))
    password_hash = db.Column(db.String(255), nullable=False)
    status = db.Column(db.String(20), nullable=False, default="active")
    role_id = db.Column(db.Integer, db.ForeignKey("roles.id"), nullable=False)
    role = db.relationship("Role")
    def set_password(self, password):
        self.password_hash = generate_password_hash(password, method="scrypt")
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class CourseCategory(TimestampMixin, db.Model):
    __tablename__ = "course_categories"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    slug = db.Column(db.String(180), unique=True, nullable=False)
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default="active", nullable=False)

class Course(TimestampMixin, db.Model):
    __tablename__ = "courses"
    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("course_categories.id"))
    category = db.relationship("CourseCategory")
    code = db.Column(db.String(60), unique=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False, index=True)
    short_description = db.Column(db.String(500))
    description = db.Column(db.Text)
    syllabus = db.Column(db.Text)
    video_url = db.Column(db.String(1000))
    actual_price = db.Column(db.Numeric(12, 2), default=0, nullable=False)
    final_price = db.Column(db.Numeric(12, 2), default=0, nullable=False)
    inclusions = db.Column(db.Text)
    lessons = db.Column(db.Integer, default=0)
    skill_level = db.Column(db.String(80))
    certificate = db.Column(db.Boolean, default=False)
    language = db.Column(db.String(80), default="English")
    image_path = db.Column(db.String(500))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)

class CourseEnquiry(TimestampMixin, db.Model):
    __tablename__ = "course_enquiries"
    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id"))
    course = db.relationship("Course")
    name = db.Column(db.String(160), nullable=False)
    email = db.Column(db.String(190), nullable=False)
    phone = db.Column(db.String(30))
    message = db.Column(db.Text)
    enquiry_type = db.Column(db.String(30), default="course")
    status = db.Column(db.String(30), default="new", nullable=False)
    admin_notes = db.Column(db.Text)

class Enrolment(TimestampMixin, db.Model):
    __tablename__ = "enrolments"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id"), nullable=False)
    payment_id = db.Column(db.Integer, db.ForeignKey("payments.id"))
    expires_at = db.Column(db.DateTime(timezone=True))
    status = db.Column(db.String(20), default="pending", nullable=False)
    user = db.relationship("User")
    course = db.relationship("Course")
    __table_args__ = (db.UniqueConstraint("user_id", "course_id", name="uq_user_course"),)

class OnlineTest(TimestampMixin, db.Model):
    __tablename__ = "online_tests"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    description = db.Column(db.Text)
    total_questions = db.Column(db.Integer, default=0)
    total_marks = db.Column(db.Numeric(10, 2), default=0)
    pass_marks = db.Column(db.Numeric(10, 2), default=0)
    duration_minutes = db.Column(db.Integer, nullable=False, default=30)
    status = db.Column(db.String(20), default="draft", nullable=False)

class TestQuestion(db.Model):
    __tablename__ = "test_questions"
    id = db.Column(db.Integer, primary_key=True)
    test_id = db.Column(db.Integer, db.ForeignKey("online_tests.id"), nullable=False)
    question_text = db.Column(db.Text, nullable=False)
    option_a = db.Column(db.Text, nullable=False)
    option_b = db.Column(db.Text, nullable=False)
    option_c = db.Column(db.Text)
    option_d = db.Column(db.Text)
    correct_option = db.Column(db.String(1), nullable=False)
    positive_mark = db.Column(db.Numeric(8, 2), default=1)
    negative_mark = db.Column(db.Numeric(8, 2), default=0)
    status = db.Column(db.String(20), default="active")
    sort_order = db.Column(db.Integer, default=0)

class TestAttempt(TimestampMixin, db.Model):
    __tablename__ = "test_attempts"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    test_id = db.Column(db.Integer, db.ForeignKey("online_tests.id"), nullable=False)
    started_at = db.Column(db.DateTime(timezone=True), nullable=False)
    deadline_at = db.Column(db.DateTime(timezone=True), nullable=False)
    submitted_at = db.Column(db.DateTime(timezone=True))
    status = db.Column(db.String(20), default="in_progress", nullable=False)
    user = db.relationship("User")
    test = db.relationship("OnlineTest")

class TestAnswer(db.Model):
    __tablename__ = "test_answers"
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey("test_attempts.id"), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey("test_questions.id"), nullable=False)
    selected_option = db.Column(db.String(1), nullable=False)
    answered_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    __table_args__ = (db.UniqueConstraint("attempt_id", "question_id", name="uq_attempt_question"),)

class TestResult(db.Model):
    __tablename__ = "test_results"
    id = db.Column(db.Integer, primary_key=True)
    attempt_id = db.Column(db.Integer, db.ForeignKey("test_attempts.id"), unique=True, nullable=False)
    score = db.Column(db.Numeric(10, 2), nullable=False)
    correct_count = db.Column(db.Integer, default=0)
    wrong_count = db.Column(db.Integer, default=0)
    unanswered_count = db.Column(db.Integer, default=0)
    passed = db.Column(db.Boolean, default=False)
    calculated_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class MemberProfile(TimestampMixin, db.Model):
    __tablename__ = "member_profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    gender = db.Column(db.String(30))
    language = db.Column(db.String(80))
    country = db.Column(db.String(100))
    profile_image = db.Column(db.String(500))
    user = db.relationship("User", backref=db.backref("profile", uselist=False))


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    token_hash = db.Column(db.String(64), unique=True, nullable=False)
    expires_at = db.Column(db.DateTime(timezone=True), nullable=False)
    used_at = db.Column(db.DateTime(timezone=True))
    user = db.relationship("User")


class Payment(TimestampMixin, db.Model):
    __tablename__ = "payments"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id"), nullable=False)
    provider = db.Column(db.String(40), nullable=False)
    provider_order_id = db.Column(db.String(190), unique=True)
    provider_payment_id = db.Column(db.String(190), unique=True)
    amount = db.Column(db.Numeric(12, 2), nullable=False)
    currency = db.Column(db.String(10), default="INR", nullable=False)
    status = db.Column(db.String(20), default="pending", nullable=False)
    verified_at = db.Column(db.DateTime(timezone=True))


class CourseMeeting(TimestampMixin, db.Model):
    __tablename__ = "course_meetings"
    id = db.Column(db.Integer, primary_key=True)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id"), nullable=False)
    title = db.Column(db.String(220), nullable=False)
    meeting_url = db.Column(db.String(1000), nullable=False)
    start_at = db.Column(db.DateTime(timezone=True))
    end_at = db.Column(db.DateTime(timezone=True))
    access_notes = db.Column(db.Text)
    status = db.Column(db.String(20), default="active", nullable=False)
    course = db.relationship("Course")


class FavouriteCourse(db.Model):
    __tablename__ = "favourite_courses"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    course_id = db.Column(db.Integer, db.ForeignKey("courses.id"), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    __table_args__ = (db.UniqueConstraint("user_id", "course_id", name="uq_favourite_user_course"),)


class Teacher(TimestampMixin, db.Model):
    __tablename__ = "teachers"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False, index=True)
    designation = db.Column(db.String(220))
    short_description = db.Column(db.String(500))
    about = db.Column(db.Text)
    experience = db.Column(db.String(100))
    expertise = db.Column(db.Text)
    education = db.Column(db.Text)
    mobile = db.Column(db.String(30))
    email = db.Column(db.String(190))
    social_links = db.Column(db.Text)
    image_path = db.Column(db.String(500))
    status = db.Column(db.String(20), default="active", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class Event(TimestampMixin, db.Model):
    __tablename__ = "events"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False, index=True)
    description = db.Column(db.Text)
    event_date = db.Column(db.DateTime(timezone=True))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class EventImage(db.Model):
    __tablename__ = "event_images"
    id = db.Column(db.Integer, primary_key=True)
    event_id = db.Column(db.Integer, db.ForeignKey("events.id"), nullable=False)
    image_path = db.Column(db.String(500), nullable=False)
    sort_order = db.Column(db.Integer, default=0)
    event = db.relationship("Event", backref=db.backref("images", lazy="select"))


class Testimonial(TimestampMixin, db.Model):
    __tablename__ = "testimonials"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    role = db.Column(db.String(220))
    content = db.Column(db.Text, nullable=False)
    image_path = db.Column(db.String(500))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class AboutCategory(TimestampMixin, db.Model):
    __tablename__ = "about_categories"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False)
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class AboutContent(TimestampMixin, db.Model):
    __tablename__ = "about_contents"
    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("about_categories.id"))
    title = db.Column(db.String(220), nullable=False)
    body = db.Column(db.Text)
    image_path = db.Column(db.String(500))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)
    category = db.relationship("AboutCategory")


class Slider(TimestampMixin, db.Model):
    __tablename__ = "sliders"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(220), nullable=False)
    text1 = db.Column(db.String(500))
    text2 = db.Column(db.String(500))
    image_path = db.Column(db.String(500), nullable=False)
    page_link = db.Column(db.String(1000))
    sort_order = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default="draft", nullable=False)


class GalleryCategory(TimestampMixin, db.Model):
    __tablename__ = "gallery_categories"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False)
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class GalleryItem(TimestampMixin, db.Model):
    __tablename__ = "gallery_items"
    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("gallery_categories.id"))
    title = db.Column(db.String(220))
    image_path = db.Column(db.String(500), nullable=False)
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)
    category = db.relationship("GalleryCategory")


class VideoCategory(TimestampMixin, db.Model):
    __tablename__ = "video_categories"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False)
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class Video(TimestampMixin, db.Model):
    __tablename__ = "videos"
    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.Integer, db.ForeignKey("video_categories.id"))
    title = db.Column(db.String(220), nullable=False)
    youtube_url = db.Column(db.String(1000), nullable=False)
    thumbnail = db.Column(db.String(500))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)
    category = db.relationship("VideoCategory")


class Download(TimestampMixin, db.Model):
    __tablename__ = "downloads"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    description = db.Column(db.Text)
    file_key = db.Column(db.String(500), nullable=False)
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class PressArticle(TimestampMixin, db.Model):
    __tablename__ = "press_articles"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(220), nullable=False)
    slug = db.Column(db.String(240), unique=True, nullable=False, index=True)
    body = db.Column(db.Text)
    image = db.Column(db.String(500))
    published_at = db.Column(db.DateTime(timezone=True))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class Partner(TimestampMixin, db.Model):
    __tablename__ = "partners"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    logo_path = db.Column(db.String(500), nullable=False)
    website_url = db.Column(db.String(1000))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class Client(TimestampMixin, db.Model):
    __tablename__ = "clients"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(220), nullable=False)
    logo_path = db.Column(db.String(500), nullable=False)
    website_url = db.Column(db.String(1000))
    status = db.Column(db.String(20), default="draft", nullable=False)
    sort_order = db.Column(db.Integer, default=0)


class Setting(TimestampMixin, db.Model):
    __tablename__ = "settings"
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(120), unique=True, nullable=False)
    value = db.Column(db.Text)
    is_public = db.Column(db.Boolean, default=False, nullable=False)


class AuditLog(db.Model):
    __tablename__ = "audit_logs"
    id = db.Column(db.Integer, primary_key=True)
    actor_user_id = db.Column(db.Integer, db.ForeignKey("users.id"))
    action = db.Column(db.String(80), nullable=False)
    entity_type = db.Column(db.String(80), nullable=False)
    entity_id = db.Column(db.Integer)
    before_json = db.Column(db.Text)
    after_json = db.Column(db.Text)
    created_at = db.Column(db.DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
