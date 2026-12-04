import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, ClipboardCheck, GraduationCap, Sparkles, UserRound, UsersRound } from "lucide-react";
import api from "../api";

const adminDashboardMetrics = [
  { key: "members", label: "Members", detail: "Registered accounts", Icon: UsersRound },
  { key: "published_courses", label: "Published courses", detail: "Visible in the catalogue", Icon: BookOpen },
  { key: "published_events", label: "Published events", detail: "Visible on the website", Icon: CalendarDays },
  { key: "active_teachers", label: "Active teachers", detail: "Profiles on the website", Icon: GraduationCap },
];

export default function Dashboard({ user }) {
  const [data, setData] = useState(null);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [paymentRequestsError, setPaymentRequestsError] = useState("");
  const [paymentRequestsLoading, setPaymentRequestsLoading] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError("");
    setLoading(true);
    const endpoint = user?.role === "admin" ? "/admin/dashboard" : "/member/courses";
    api.get(endpoint).then(r => {
      if (!cancelled) setData(r.data.data);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load dashboard.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    setPaymentRequests([]);
    setPaymentRequestsError("");
    if (user?.role !== "admin") {
      setPaymentRequestsLoading(true);
      api.get("/member/payments").then(r => {
        if (!cancelled) setPaymentRequests(r.data.data || []);
      }).catch(e => {
        if (!cancelled) setPaymentRequestsError(e.response?.data?.message || "Could not load enrolment requests.");
      }).finally(() => {
        if (!cancelled) setPaymentRequestsLoading(false);
      });
    } else {
      setPaymentRequestsLoading(false);
    }
    return () => { cancelled = true; };
  }, [user]);
  const isAdmin = user?.role === "admin";
  const displayName = user?.full_name?.trim() || (isAdmin ? "Administrator" : "Member");
  const firstName = displayName.split(/\s+/)[0];
  const initials = displayName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const enrollmentCount = Array.isArray(data) ? data.length : 0;
  return (
    <main className="page dashboard-page">
      <section className="section page-header dashboard-page-header">
        <div className="container">
          <div className="dashboard-header-content">
            <div className="dashboard-header-copy">
              <p className="eyebrow">{isAdmin ? "ADMINISTRATION" : "MEMBER AREA"}</p>
              <h1>Welcome back, {firstName}</h1>
              <p className="dashboard-intro">
                {isAdmin
                  ? "Your overview of Yuvaa Yoga activity and site management."
                  : "Your practice, programmes, and learning tools are ready when you are."}
              </p>
            </div>
            <div className="dashboard-identity" aria-label={`${displayName}, ${isAdmin ? "administrator" : "member"}`}>
              <span className="dashboard-avatar" aria-hidden="true">{initials}</span>
              <span className="dashboard-identity-copy"><strong>{displayName}</strong><small>{isAdmin ? "Administrator" : "Member account"}</small></span>
            </div>
          </div>
        </div>
      </section>
      {error && <div className="container"><p className="error" role="alert">{error}</p></div>}
      <section className={`section dashboard-content ${isAdmin ? "admin-dashboard-content" : "member-dashboard-content"}`}>
        <div className="container">
          {loading && isAdmin && <p className="content-state" role="status">Loading your dashboard...</p>}
          {isAdmin && data && (
            <>
              <div className="dashboard-metric-grid" aria-label="Website overview">
                {adminDashboardMetrics.map(({ key, label, detail, Icon }) => (
                  <article key={key} className="dashboard-metric">
                    <div className="dashboard-metric-top">
                      <span>{label}</span>
                      <span className="dashboard-metric-icon"><Icon size={18} aria-hidden="true" /></span>
                    </div>
                    <strong>{typeof data[key] === "number" && Number.isFinite(data[key]) ? data[key] : "—"}</strong>
                    <small>{detail}</small>
                  </article>
                ))}
              </div>
              <div className="admin-tools admin-dashboard-tools">
                <div>
                  <p className="eyebrow">ADMIN WORKSPACE</p>
                  <h2>Manage Yuvaa Yoga</h2>
                  <p>Update programmes, people, assessments, and the content shown across the public website.</p>
                </div>
                <Link className="button" to="/admin">Open content manager <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            </>
          )}
          {!isAdmin && (
            <>
              <div className="member-welcome-card">
                <div>
                  <p className="eyebrow"><Sparkles size={14} aria-hidden="true" /> YOUR YUVAA YOGA SPACE</p>
                  <h2>Keep growing with your practice</h2>
                  <p>Choose a programme, keep your details current, and continue learning from one place.</p>
                </div>
                <Link className="button" to="/courses">Explore courses <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>

              <section className="member-learning-overview" aria-label="Learning overview">
                <div className="member-learning-count">
                  <span className="member-learning-icon"><BookOpen size={20} aria-hidden="true" /></span>
                  <strong>{loading || error ? "—" : enrollmentCount}</strong>
                  <span>active course {enrollmentCount === 1 ? "enrolment" : "enrolments"}</span>
                </div>
                <div className="member-learning-copy">
                  <p className="eyebrow">YOUR LEARNING</p>
                  <h2>{enrollmentCount ? "Pick up where you left off" : "Your next step starts here"}</h2>
                  <p>{loading
                    ? "Loading your active course enrolments."
                    : error
                      ? "Your course information could not be loaded right now."
                      : enrollmentCount
                        ? "Open your course meetings below or take an available online test."
                        : "Explore a programme or review your profile to get started."}</p>
                </div>
                <Link className="member-learning-link" to={enrollmentCount ? "/tests" : "/courses"}>
                  {enrollmentCount ? "Go to online tests" : "Browse programmes"} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </section>

              <div className="member-workflow-heading">
                <div>
                  <p className="eyebrow">A SIMPLE MEMBER JOURNEY</p>
                  <h2>Recommended next steps</h2>
                </div>
                <p>Follow these steps in any order. Your enrolled courses and meeting links appear below.</p>
              </div>
              <div className="member-action-grid" aria-label="Recommended member workflow">
                <Link className="member-action-card" to="/courses">
                  <span className="member-step-number">01</span>
                  <span className="member-action-icon"><BookOpen size={21} aria-hidden="true" /></span>
                  <span className="member-action-copy"><strong>Choose a programme</strong><small>Browse courses, open a programme, and send an enquiry or request enrolment.</small></span>
                  <ArrowRight className="member-action-arrow" size={18} aria-hidden="true" />
                </Link>
                <Link className="member-action-card" to="/profile">
                  <span className="member-step-number">02</span>
                  <span className="member-action-icon"><UserRound size={21} aria-hidden="true" /></span>
                  <span className="member-action-copy"><strong>Review your profile</strong><small>Keep your contact and account details up to date.</small></span>
                  <ArrowRight className="member-action-arrow" size={18} aria-hidden="true" />
                </Link>
                <Link className="member-action-card" to="/tests">
                  <span className="member-step-number">03</span>
                  <span className="member-action-icon"><ClipboardCheck size={21} aria-hidden="true" /></span>
                  <span className="member-action-copy"><strong>Continue learning</strong><small>Take an available online test or open an enrolled course below.</small></span>
                  <ArrowRight className="member-action-arrow" size={18} aria-hidden="true" />
                </Link>
              </div>

              <section className="member-enrollments" aria-labelledby="member-payment-requests-title">
                <div className="member-section-heading">
                  <div>
                    <p className="eyebrow">ENROLMENT WORKFLOW</p>
                    <h2 id="member-payment-requests-title">My enrolment requests</h2>
                  </div>
                </div>
                {paymentRequestsLoading ? <p className="content-state" role="status">Loading your requests...</p> : null}
                {paymentRequestsError && <p className="error" role="alert">{paymentRequestsError}</p>}
                {!paymentRequestsLoading && !paymentRequestsError && paymentRequests.length > 0 && (
                  <>
                    <div className="course-list">
                      {paymentRequests.map(request => (
                        <article className="member-course" key={request.id}>
                          <div className="member-course-heading">
                            <div>
                              <p className="eyebrow">ENROLMENT REQUEST</p>
                              <strong>{request.course_name}</strong>
                            </div>
                            <span className={`payment-status status-${request.status}`}>{request.status}</span>
                          </div>
                          <p className="muted">{request.currency} {request.amount} · Payment verification is not configured; this request does not grant course access.</p>
                        </article>
                      ))}
                    </div>
                  </>
                )}
                {!paymentRequestsLoading && !paymentRequestsError && paymentRequests.length === 0 && (
                  <p className="muted">You do not have any enrolment requests yet. Request one from a published course page.</p>
                )}
              </section>

              <section className="member-enrollments" aria-labelledby="member-enrollments-title">
                <div className="member-section-heading">
                  <div>
                    <p className="eyebrow">YOUR LEARNING</p>
                    <h2 id="member-enrollments-title">My enrolled courses</h2>
                  </div>
                  {data?.length > 0 && <span className="admin-count">{data.length} {data.length === 1 ? "course" : "courses"}</span>}
                </div>
                {loading ? <p className="content-state" role="status">Loading your courses...</p> : data?.length ? (
                  <div className="course-list">
                    {data.map(x => <MemberCourse key={x.course_id} course={x} />)}
                  </div>
                ) : !error && (
                  <div className="member-empty-state">
                    <span className="member-empty-icon"><BookOpen size={24} aria-hidden="true" /></span>
                    <div>
                      <h3>No active course enrolments yet</h3>
                      <p>Explore the available programmes and send an enquiry to get started.</p>
                      <Link className="text-link" to="/courses">Browse yoga courses <ArrowRight size={15} aria-hidden="true" /></Link>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function MemberCourse({ course }) {
  const [meetings, setMeetings] = useState(null);
  const [error, setError] = useState("");
  const [meetingsOpen, setMeetingsOpen] = useState(false);
  const [loadingMeetings, setLoadingMeetings] = useState(false);

  async function toggleMeetings() {
    if (meetings !== null) {
      setMeetingsOpen(open => !open);
      return;
    }
    setError("");
    setLoadingMeetings(true);
    try {
      const response = await api.get(`/member/courses/${course.course_id}/meetings`);
      setMeetings(response.data.data || []);
      setMeetingsOpen(true);
    } catch (e) {
      setError(e.response?.data?.message || "Could not load course meetings.");
    } finally {
      setLoadingMeetings(false);
    }
  }

  return (
    <article className="member-course">
      <div className="member-course-heading">
        <div><p className="eyebrow">ENROLLED PROGRAMME</p><strong>{course.name}</strong></div>
        <button type="button" className="outline" onClick={toggleMeetings} aria-expanded={meetingsOpen} disabled={loadingMeetings}>
          {loadingMeetings ? "Loading..." : meetingsOpen ? "Hide meetings" : "Show meetings"}
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      {meetingsOpen && meetings?.map(meeting => <p className="member-meeting-link" key={meeting.id}><a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer">{meeting.title} <ArrowRight size={15} aria-hidden="true" /></a></p>)}
      {meetingsOpen && meetings?.length === 0 && <p className="muted">No meetings are scheduled yet.</p>}
    </article>
  );
}



