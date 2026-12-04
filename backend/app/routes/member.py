from datetime import datetime, timedelta, timezone
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity
from ..extensions import db
from ..models import (User, Enrolment, OnlineTest, TestQuestion, TestAttempt,
                      TestAnswer, TestResult, MemberProfile, FavouriteCourse, Course,
                      CourseMeeting, Payment)
from ..security import roles_required
from ..utils import error

bp = Blueprint("member", __name__)

def _utc_datetime(value):
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _is_current_enrolment(enrolment, now=None):
    if not enrolment or enrolment.status != "active":
        return False
    if enrolment.expires_at is None:
        return True
    return _utc_datetime(enrolment.expires_at) > (now or datetime.now(timezone.utc))


@bp.get("/courses")
@roles_required("member")
def my_courses():
    user_id = int(get_jwt_identity())
    now = datetime.now(timezone.utc)
    rows = [
        enrolment for enrolment in Enrolment.query.filter_by(user_id=user_id, status="active").all()
        if _is_current_enrolment(enrolment, now)
    ]
    return jsonify({"success": True, "data": [{"course_id": e.course_id, "name": e.course.name, "slug": e.course.slug} for e in rows]})

@bp.get("/tests")
@roles_required("member")
def available_tests():
    tests = OnlineTest.query.filter_by(status="published").all()
    return jsonify({"success": True, "data": [{"id": t.id, "name": t.name, "description": t.description,
                    "duration_minutes": t.duration_minutes, "total_questions": t.total_questions} for t in tests]})

@bp.post("/tests/<int:test_id>/attempts")
@roles_required("member")
def start_attempt(test_id):
    test = db.session.get(OnlineTest, test_id)
    if not test or test.status != "published":
        return error("Test is not available.", 404)
    questions = TestQuestion.query.filter_by(test_id=test.id, status="active").order_by(TestQuestion.sort_order.asc()).all()
    if not questions:
        return error("This test is not ready yet.", 409)
    user_id = int(get_jwt_identity())
    now = datetime.now(timezone.utc)
    active_attempt = TestAttempt.query.filter_by(user_id=user_id, test_id=test.id, status="in_progress").first()
    if active_attempt:
        if now <= _utc_datetime(active_attempt.deadline_at):
            answers = TestAnswer.query.filter_by(attempt_id=active_attempt.id).all()
            return jsonify({
                "success": True,
                "resumed": True,
                "attempt": {"id": active_attempt.id, "deadline_at": _utc_datetime(active_attempt.deadline_at).isoformat()},
                "questions": [{"id": q.id, "question_text": q.question_text, "option_a": q.option_a,
                               "option_b": q.option_b, "option_c": q.option_c, "option_d": q.option_d} for q in questions],
                "answers": [{"question_id": answer.question_id, "selected_option": answer.selected_option} for answer in answers],
            })
        active_attempt.status = "expired"
        db.session.flush()
    attempt = TestAttempt(user_id=user_id, test_id=test.id, started_at=now,
                          deadline_at=now + timedelta(minutes=test.duration_minutes))
    db.session.add(attempt)
    db.session.flush()
    db.session.commit()
    # Deliberately omit correct_option, positive_mark and negative_mark.
    return jsonify({"success": True, "resumed": False,
                    "attempt": {"id": attempt.id, "deadline_at": attempt.deadline_at.isoformat()},
                    "questions": [{"id": q.id, "question_text": q.question_text, "option_a": q.option_a,
                                   "option_b": q.option_b, "option_c": q.option_c, "option_d": q.option_d} for q in questions],
                    "answers": []}), 201

@bp.put("/attempts/<int:attempt_id>/answers/<int:question_id>")
@roles_required("member")
def save_answer(attempt_id, question_id):
    attempt = db.session.get(TestAttempt, attempt_id)
    user_id = int(get_jwt_identity())
    if not attempt or attempt.user_id != user_id:
        return error("Attempt not found.", 404)
    now = datetime.now(timezone.utc)
    if attempt.status != "in_progress" or now > _utc_datetime(attempt.deadline_at):
        return error("Attempt is no longer active.", 409)
    question = db.session.get(TestQuestion, question_id)
    if not question or question.test_id != attempt.test_id:
        return error("Question does not belong to this test.", 404)
    data = request.get_json(silent=True)
    selected = data.get("selected_option") if isinstance(data, dict) else None
    if not isinstance(selected, str):
        return error("selected_option must be A, B, C or D.")
    selected = selected.upper()
    if selected not in {"A", "B", "C", "D"}:
        return error("selected_option must be A, B, C or D.")
    answer = TestAnswer.query.filter_by(attempt_id=attempt.id, question_id=question.id).first()
    if answer:
        answer.selected_option = selected
        answer.answered_at = now
    else:
        db.session.add(TestAnswer(attempt_id=attempt.id, question_id=question.id, selected_option=selected))
    db.session.commit()
    return jsonify({"success": True, "message": "Answer saved."})

@bp.post("/attempts/<int:attempt_id>/submit")
@roles_required("member")
def submit_attempt(attempt_id):
    attempt = db.session.get(TestAttempt, attempt_id)
    user_id = int(get_jwt_identity())
    if not attempt or attempt.user_id != user_id:
        return error("Attempt not found.", 404)
    existing = TestResult.query.filter_by(attempt_id=attempt.id).first()
    if existing:
        return jsonify({"success": True, "result": {"score": str(existing.score), "passed": existing.passed}})
    if attempt.status != "in_progress":
        return error("Attempt cannot be submitted.", 409)
    now = datetime.now(timezone.utc)
    if now > _utc_datetime(attempt.deadline_at):
        attempt.status = "expired"
        db.session.commit()
        return error("Attempt deadline has passed.", 409)
    answers = {a.question_id: a.selected_option for a in TestAnswer.query.filter_by(attempt_id=attempt.id).all()}
    questions = TestQuestion.query.filter_by(test_id=attempt.test_id, status="active").all()
    from decimal import Decimal
    score, correct, wrong = Decimal("0"), 0, 0
    for q in questions:
        selected = answers.get(q.id)
        if not selected:
            continue
        if selected == q.correct_option:
            score += Decimal(q.positive_mark or 0)
            correct += 1
        else:
            score -= Decimal(q.negative_mark or 0)
            wrong += 1
    unanswered = max(len(questions) - correct - wrong, 0)
    test = attempt.test
    result = TestResult(attempt_id=attempt.id, score=score, correct_count=correct, wrong_count=wrong,
                        unanswered_count=unanswered, passed=score >= Decimal(test.pass_marks or 0))
    attempt.status, attempt.submitted_at = "submitted", now
    db.session.add(result)
    db.session.commit()
    return jsonify({"success": True, "result": {"score": str(score), "correct_count": correct,
                    "wrong_count": wrong, "unanswered_count": unanswered, "passed": result.passed}})


@bp.route("/profile", methods=["GET", "PATCH"])
@roles_required("member")
def profile():
    user = db.session.get(User, int(get_jwt_identity()))
    row = MemberProfile.query.filter_by(user_id=user.id).first()
    if request.method == "GET":
        return jsonify({"success": True, "data": {
            "full_name": user.full_name, "email": user.email, "phone": user.phone,
            "gender": row.gender if row else None, "language": row.language if row else None,
            "country": row.country if row else None, "profile_image": row.profile_image if row else None}})
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error("Provide profile details.")
    updates = {}
    for field, maximum in (("full_name", 160), ("phone", 30), ("gender", 30),
                           ("language", 80), ("country", 100), ("profile_image", 500)):
        if field in data:
            value = data[field]
            if not isinstance(value, str):
                return error(f"{field.replace('_', ' ').capitalize()} must be text.")
            value = value.strip()
            if len(value) > maximum or (field == "full_name" and not value):
                return error(f"Invalid {field.replace('_', ' ')}.")
            updates[field] = value
    if "full_name" in updates:
        user.full_name = updates["full_name"]
    if "phone" in updates:
        user.phone = updates["phone"] or None
    if not row:
        row = MemberProfile(user_id=user.id)
        db.session.add(row)
    for field in ("gender", "language", "country", "profile_image"):
        if field in updates:
            setattr(row, field, updates[field] or None)
    db.session.commit()
    return jsonify({"success": True, "data": {
        "full_name": user.full_name, "email": user.email, "phone": user.phone,
        "gender": row.gender, "language": row.language, "country": row.country,
        "profile_image": row.profile_image,
    }})


@bp.route("/courses/<int:course_id>/favourite", methods=["GET", "POST", "DELETE"])
@roles_required("member")
def favourite_course(course_id):
    user_id = int(get_jwt_identity())
    course = db.session.get(Course, course_id)
    if not course:
        return error("Course not found.", 404)
    if request.method != "DELETE" and course.status != "published":
        return error("Course is not available.", 404)
    row = FavouriteCourse.query.filter_by(user_id=user_id, course_id=course_id).first()
    if request.method == "GET":
        return jsonify({"success": True, "data": {"favourited": row is not None}})
    if request.method == "DELETE":
        if row:
            db.session.delete(row)
            db.session.commit()
        return jsonify({"success": True, "message": "Favourite removed."})
    if not row:
        db.session.add(FavouriteCourse(user_id=user_id, course_id=course_id))
        db.session.commit()
    return jsonify({"success": True, "message": "Course added to favourites."}), 201


@bp.post("/courses/<int:course_id>/purchase")
@roles_required("member")
def purchase_course(course_id):
    course = db.session.get(Course, course_id)
    if not course or course.status != "published":
        return error("Course is not available.", 404)
    user_id = int(get_jwt_identity())
    active_enrolment = Enrolment.query.filter_by(
        user_id=user_id, course_id=course_id, status="active",
    ).first()
    if _is_current_enrolment(active_enrolment):
        return error("You already have active access to this course.", 409)
    existing = Payment.query.filter_by(user_id=user_id, course_id=course_id, status="pending").first()
    if existing:
        return jsonify({"success": True, "data": {"payment_id": existing.id,
                        "amount": str(existing.amount), "currency": existing.currency,
                        "status": existing.status}})
    payment = Payment(user_id=user_id, course_id=course_id, provider="unconfigured",
                      amount=course.final_price, currency="INR", status="pending")
    db.session.add(payment)
    db.session.commit()
    return jsonify({"success": True, "data": {"payment_id": payment.id,
                    "amount": str(payment.amount), "currency": payment.currency,
                    "status": payment.status,
                    "message": "Pending payment. Server-side provider verification is required before enrolment."}}), 201


@bp.get("/payments")
@roles_required("member")
def my_payment_requests():
    user_id = int(get_jwt_identity())
    rows = db.session.query(Payment, Course).join(
        Course, Payment.course_id == Course.id,
    ).filter(
        Payment.user_id == user_id,
    ).order_by(Payment.created_at.desc(), Payment.id.desc()).limit(100).all()
    return jsonify({"success": True, "data": [{
        "id": payment.id,
        "course_id": course.id,
        "course_name": course.name,
        "amount": str(payment.amount),
        "currency": payment.currency,
        "status": payment.status,
        "provider": payment.provider,
        "created_at": payment.created_at.isoformat() if payment.created_at else None,
    } for payment, course in rows]})


@bp.get("/courses/<int:course_id>/meetings")
@roles_required("member")
def course_meetings(course_id):
    user_id = int(get_jwt_identity())
    enrolment = Enrolment.query.filter_by(
        user_id=user_id, course_id=course_id, status="active",
    ).first()
    if not _is_current_enrolment(enrolment):
        return error("Active enrolment is required.", 403)
    rows = CourseMeeting.query.filter_by(course_id=course_id, status="active").order_by(
        CourseMeeting.start_at.asc(), CourseMeeting.id.asc(),
    ).all()
    return jsonify({"success": True, "data": [{"id": x.id, "title": x.title,
                    "meeting_url": x.meeting_url, "start_at": x.start_at.isoformat() if x.start_at else None,
                    "end_at": x.end_at.isoformat() if x.end_at else None,
                    "access_notes": x.access_notes} for x in rows]})


@bp.get("/attempts/<int:attempt_id>/result")
@roles_required("member")
def attempt_result(attempt_id):
    attempt = db.session.get(TestAttempt, attempt_id)
    user_id = int(get_jwt_identity())
    if not attempt or attempt.user_id != user_id:
        return error("Attempt not found.", 404)
    result = TestResult.query.filter_by(attempt_id=attempt.id).first()
    if not result:
        return error("Result is not available yet.", 404)
    return jsonify({"success": True, "data": {"attempt_id": attempt.id,
                    "score": str(result.score), "correct_count": result.correct_count,
                    "wrong_count": result.wrong_count, "unanswered_count": result.unanswered_count,
                    "passed": result.passed, "submitted_at": attempt.submitted_at.isoformat() if attempt.submitted_at else None}})
