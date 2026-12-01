import click
from app import create_app
from app.extensions import db
from app.models import User, Role

app = create_app()

@app.cli.command("seed-legacy-content")
def seed_legacy_content():
    """Populate the starter database with Yuvaa Yoga reference content and local image paths."""
    from app.models import (Course, CourseCategory, Teacher, Event, EventImage, Slider,
                            GalleryCategory, GalleryItem)

    categories = [
        ("University Affiliated Courses", "university-affiliated"),
        ("Yoga Alliance Certifications", "yoga-alliance"),
        ("Speciality Yoga", "speciality-yoga"),
    ]
    category_rows = {}
    for name, slug in categories:
        row = CourseCategory.query.filter_by(slug=slug).first()
        if not row:
            row = CourseCategory(name=name, slug=slug, status="active")
            db.session.add(row)
            db.session.flush()
        category_rows[slug] = row

    courses = [
        ("MSc In Yoga (lateral entry)", "msc-yoga-lateral-entry", "university-affiliated", "/img/home/1.jpg"),
        ("P.G Diploma in Yoga", "pg-diploma-in-yoga", "university-affiliated", "/img/home/2.jpg"),
        ("Diploma in Yoga", "diploma-in-yoga", "university-affiliated", "/img/home/3.jpg"),
        ("Certificate in Yoga", "certificate-in-yoga", "university-affiliated", "/img/home/4.jpg"),
        ("RYS 300 Hrs Yoga Certification", "rys-300-hours", "yoga-alliance", "/img/home/40.jpg"),
        ("RYS 200 Hrs Yoga Certification", "rys-200-hours", "yoga-alliance", "/img/home/41.jpg"),
        ("Pre-Natal Yoga Certificate", "pre-natal-yoga", "speciality-yoga", "/img/home/42.jpg"),
        ("Sports Yoga", "sports-yoga", "speciality-yoga", "/img/service/1.jpg"),
        ("Dual Certificate Program", "dual-certificate-program", "university-affiliated", "/img/home/1.jpg"),
        ("Children's Yoga (RCYT)", "childrens-yoga", "speciality-yoga", "/img/service/2.jpg"),
        ("Ayurveda & Yoga Course", "ayurveda-yoga", "speciality-yoga", "/img/service/3.jpg"),
    ]
    for sort, (name, slug, cat_slug, image) in enumerate(courses):
        row = Course.query.filter_by(slug=slug).first()
        if not row:
            row = Course(name=name, slug=slug, category=category_rows[cat_slug],
                         short_description="An internationally oriented Yuvaa Yoga training programme.",
                         description="Learn authentic yoga practice, teaching methodology and holistic wellness.",
                         image_path=image, status="published", sort_order=sort)
            db.session.add(row)

    teachers = [
        ("Dr. Yuva Dayalan", "dr-yuva-dayalan", "Founder / International Yoga Master", "/img/timeline/1.png"),
        ("Anandan", "anandan", "Yoga Master", "/img/timeline/2.png"),
        ("Shiny", "shiny", "Yoga Instructor", "/img/timeline/3.png"),
    ]
    for sort, (name, slug, designation, image) in enumerate(teachers):
        if not Teacher.query.filter_by(slug=slug).first():
            db.session.add(Teacher(name=name, slug=slug, designation=designation,
                                   short_description="Experienced Yuvaa Yoga trainer and programme guide.",
                                   image_path=image, status="active", sort_order=sort))

    events = [
        ("International Yoga Championship", "international-yoga-championship", "/img/resources/1.jpg"),
        ("Yoga World Championship India", "yoga-world-championship-india", "/img/resources/yogaworldchampionshipindia.jpg"),
        ("Yoga World Championship Hong Kong", "yoga-world-championship-hong-kong", "/img/resources/yogaworldchampisionchiphongkong.jpg"),
        ("Guinness Yoga World Record India", "guinness-yoga-world-record-india", "/img/resources/guinnesworldrecordindia.jpg"),
    ]
    for sort, (name, slug, image) in enumerate(events):
        event = Event.query.filter_by(slug=slug).first()
        if not event:
            event = Event(name=name, slug=slug, description="A Yuvaa Yoga international event and championship.",
                          status="published", sort_order=sort)
            db.session.add(event)
            db.session.flush()
        if not EventImage.query.filter_by(event_id=event.id).first():
            db.session.add(EventImage(event_id=event.id, image_path=image, sort_order=0))

    for n in range(1, 14):
        image = f"/img/slider/01/{n}.jpg"
        if not Slider.query.filter_by(image_path=image).first():
            db.session.add(Slider(title="Yuvaa Yoga", text1="Authentic Yoga Education",
                                  text2="International training and programmes", image_path=image,
                                  page_link="/courses", status="published", sort_order=n))

    gallery_categories = [
        ("International Championships", "international-championships"),
        ("Yuvaa Studio", "yuvaa-studio"),
        ("Yoga Festivals", "yoga-festivals"),
    ]
    for sort, (name, slug) in enumerate(gallery_categories):
        cat = GalleryCategory.query.filter_by(slug=slug).first()
        if not cat:
            cat = GalleryCategory(name=name, slug=slug, status="published", sort_order=sort)
            db.session.add(cat)
            db.session.flush()
        if not GalleryItem.query.filter_by(category_id=cat.id).first():
            start = (sort * 20) + 1
            for index in range(12):
                image_number = start + index
                if image_number > 121:
                    break
                db.session.add(GalleryItem(category_id=cat.id, title=name,
                                           image_path=f"/img/gallery/{image_number}.jpg",
                                           status="published", sort_order=index))
    db.session.commit()
    click.echo("Legacy Yuvaa Yoga content seeded.")

@app.cli.command("seed-admin")
def seed_admin():
    """Create the first admin from environment variables; never hardcode credentials."""
    import os
    email = os.getenv("INITIAL_ADMIN_EMAIL", "").strip().lower()
    password = os.getenv("INITIAL_ADMIN_PASSWORD", "")
    if not email or not password or len(password) < 12:
        raise click.ClickException("Set INITIAL_ADMIN_EMAIL and a unique INITIAL_ADMIN_PASSWORD (12+ chars) in .env.")
    if User.query.filter_by(email=email).first():
        click.echo("An account with this email already exists.")
        return
    role = Role.query.filter_by(name="admin").first()
    if not role:
        role = Role(name="admin")
        db.session.add(role)
        db.session.flush()
    user = User(full_name="Site Administrator", email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    click.echo(f"Admin account created: {email}")
