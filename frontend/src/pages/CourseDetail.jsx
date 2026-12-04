import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import api from "../api";

export default function CourseDetail({ user, authLoading = false }) {
  const { slug } = useParams();
  const location = useLocation();
  const returnToCourse = { from: { pathname: location.pathname } };
  const [course, setCourse] = useState(null);
  const [message, setMessage] = useState("");
  const [pageError, setPageError] = useState("");
  const [enquiryError, setEnquiryError] = useState("");
  const [actionError, setActionError] = useState("");
  const [favourite, setFavourite] = useState(false);
  const [favouriteLoading, setFavouriteLoading] = useState(false);
  const [purchasePending, setPurchasePending] = useState(false);
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setCourse(null);
    setPageError("");
    setMessage("");
    setEnquiryError("");
    setActionError("");
    setFavourite(false);
    setPurchasePending(false);
    api.get(`/public/courses/${slug}`).then(r => {
      if (!cancelled) setCourse(r.data.data);
    }).catch(e => {
      if (!cancelled) setPageError(e.response?.data?.message || "Course not found.");
    });
    return () => { cancelled = true; };
  }, [slug]);

  useEffect(() => {
    if (!course || user?.role !== "member") return undefined;
    let cancelled = false;
    setFavouriteLoading(true);
    api.get(`/member/courses/${course.id}/favourite`).then(response => {
      if (!cancelled) setFavourite(response.data.data.favourited);
    }).catch(e => {
      if (!cancelled) setActionError(e.response?.data?.message || "Could not load saved course status.");
    }).finally(() => {
      if (!cancelled) setFavouriteLoading(false);
    });
    return () => { cancelled = true; };
  }, [course, user?.role]);

  async function enquire(e) {
    e.preventDefault();
    const formElement = e.currentTarget;
    const form = new FormData(formElement);
    setEnquirySubmitting(true);
    setEnquiryError("");
    setMessage("");
    try {
      await api.post("/public/course-enquiries", {
        course_id: course.id, name: form.get("name"), email: form.get("email"),
        phone: form.get("phone"), message: form.get("message"),
      });
      setMessage("Your enquiry has been received.");
      formElement.reset();
    } catch (e) {
      setEnquiryError(e.response?.data?.message || "Could not submit enquiry.");
    } finally {
      setEnquirySubmitting(false);
    }
  }

  async function toggleFavourite() {
    setActionError("");
    try {
      await api.request({ method: favourite ? "delete" : "post", url: `/member/courses/${course.id}/favourite` });
      setFavourite(!favourite);
    } catch (e) {
      setActionError(e.response?.data?.message || "Could not update saved courses.");
    }
  }

  async function requestEnrolment() {
    setActionError("");
    try {
      await api.post(`/member/courses/${course.id}/purchase`);
      setPurchasePending(true);
    } catch (e) {
      setActionError(e.response?.data?.message || "Could not start enrolment.");
    }
  }

  if (pageError) return <main className="section page"><div className="container"><p className="error">{pageError}</p><Link to="/courses">Back to programmes</Link></div></main>;
  if (!course) return <main className="section page"><p className="muted">Loading course&hellip;</p></main>;
  const finalPrice = Number(course.final_price);
  const actualPrice = Number(course.actual_price);
  return (
    <main className="section page course-detail">
      <div className="container">
        <div className="course-detail-grid">
          <div className="course-info">
            {course.image_path ? <img src={course.image_path} alt={course.name} className="course-hero-img" /> : <div className="course-img-placeholder"><span>🧘</span></div>}
            <p className="eyebrow">{course.category || "YOGA PROGRAMME"}</p>
            <h1>{course.name}</h1>
            {course.short_description && <p className="lead">{course.short_description}</p>}
            {course.description && <p className="course-copy">{course.description}</p>}
            <div className="meta">
              {course.lessons > 0 && <span><strong>Lessons:</strong> {course.lessons}</span>}
              {course.language && <span><strong>Language:</strong> {course.language}</span>}
              {course.skill_level && <span><strong>Level:</strong> {course.skill_level}</span>}
              {course.certificate && <span><strong>Certificate:</strong> Yes</span>}
            </div>
            <div className="course-detail-price">
              <strong className="price">{finalPrice > 0 ? `₹${finalPrice.toLocaleString("en-IN")}` : "Contact for pricing"}</strong>
              {actualPrice > finalPrice && finalPrice > 0 && <span className="old">₹{actualPrice.toLocaleString("en-IN")}</span>}
            </div>
            {course.syllabus && <section className="course-detail-section">
              <h2>Course syllabus</h2>
              <p>{course.syllabus}</p>
            </section>}
            {course.inclusions && <section className="course-detail-section">
              <h2>What's included</h2>
              <p>{course.inclusions}</p>
            </section>}
            {course.video_url && <a className="button course-video-link" href={course.video_url} target="_blank" rel="noopener noreferrer">Watch course introduction</a>}
          {user?.role === "member" && <div className="course-member-actions">
              {actionError && <p className="error">{actionError}</p>}
            <button type="button" className="outline" aria-pressed={favourite} onClick={toggleFavourite} disabled={favouriteLoading}>
              {favouriteLoading ? "Loading saved status..." : favourite ? "Remove saved course" : "Save course"}
            </button>
              <button type="button" className="button" onClick={requestEnrolment} disabled={purchasePending}>
                {purchasePending ? "Payment pending" : "Request enrolment"}
              </button>
            {purchasePending && <p className="muted" role="status">Your request is recorded. Payment processing is not configured yet, so course access is not granted until payment is verified. Contact us for current booking arrangements.</p>}
            </div>}
          {!user && !authLoading && <div className="course-member-signin">
            <p className="eyebrow">MEMBER ENROLMENT</p>
            <h2>Continue with a member account</h2>
            <p>Sign in or create an account to save this course and request enrolment. You can still send the course enquiry form without signing in.</p>
            <div className="course-member-signin-actions">
              <Link className="button" to="/login" state={returnToCourse}>Sign in to continue</Link>
              <Link className="text-link" to="/register" state={returnToCourse}>Create member account</Link>
            </div>
          </div>}
          </div>
          <div className="enquiry-form">
            <form className="auth-card" onSubmit={enquire}>
              <h2>Course enquiry</h2>
            {message && <p className="success" role="status">{message}</p>}
            {enquiryError && <p className="error" role="alert">{enquiryError}</p>}
              <label>Name <input name="name" required defaultValue={user?.full_name || ""} /></label>
              <label>Email <input type="email" name="email" required defaultValue={user?.email || ""} /></label>
              <label>Phone <input name="phone" /></label>
              <label>Message <textarea name="message" /></label>
              <button className="button full" disabled={enquirySubmitting}>{enquirySubmitting ? "Sending..." : "Send enquiry"}</button>
            </form>
            <div className="back-link"><Link to="/courses">&larr; Back to courses</Link></div>
          </div>
        </div>
      </div>
    </main>
  );
}
