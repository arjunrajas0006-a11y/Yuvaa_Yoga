import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, ClipboardList, MessageSquareText, UsersRound } from "lucide-react";
import api from "../api";

const metrics = [
  { key: "members", label: "Total members", destination: "members", tone: "green" },
  { key: "published_courses", label: "Published courses", destination: "courses", tone: "gold" },
  { key: "published_events", label: "Published events", destination: "events", tone: "coral" },
  { key: "active_teachers", label: "Active teachers", destination: "teachers", tone: "mint" },
];

const workflows = [
  {
    number: "01",
    title: "Set up the course catalogue",
    description: "Create course categories, add programme details, then publish courses.",
    action: "Manage categories",
    destination: "categories",
    Icon: BookOpen,
  },
  {
    number: "02",
    title: "Keep the website current",
    description: "Update teachers, events, gallery, and resources; publish public-facing content.",
    action: "Manage teachers",
    destination: "teachers",
    Icon: UsersRound,
  },
  {
    number: "03",
    title: "Respond to enquiries",
    description: "Review course and contact enquiries, update their status, and add notes.",
    action: "Review enquiries",
    destination: "enquiries",
    Icon: MessageSquareText,
  },
  {
    number: "04",
    title: "Prepare member assessments",
    description: "Create a test, add its questions, then publish it for signed-in members.",
    action: "Manage tests",
    destination: "tests",
    Icon: ClipboardList,
  },
];

export default function AdminDashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    api.get("/admin/dashboard")
      .then(response => {
        if (!cancelled) setData(response.data.data);
      })
      .catch(e => {
        if (!cancelled) setError(e.response?.data?.message || "Could not load dashboard data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refresh]);

  if (loading && !data) return <p className="content-state" role="status">Loading dashboard...</p>;
  if (error && !data) return (
    <div>
      <p className="content-state error" role="alert">{error}</p>
      <button className="outline" type="button" onClick={() => setRefresh(value => value + 1)}>Try again</button>
    </div>
  );

  return (
    <div className="admin-dashboard">
      {error && <p className="content-state error" role="alert">{error}</p>}
      <section className="admin-metric-grid" aria-label="Website totals">
        {metrics.map(metric => (
          <button
            type="button"
            className={`admin-metric-card ${metric.tone}`}
            key={metric.key}
            onClick={() => onNavigate(metric.destination)}
          >
            <span>{metric.label}</span>
            <strong>{data?.[metric.key] ?? 0}</strong>
            <small>Manage {metric.label.toLowerCase()} <span aria-hidden="true">&rarr;</span></small>
          </button>
        ))}
      </section>

      <section className="admin-workflow-panel" aria-labelledby="admin-workflow-title">
        <div className="admin-workflow-heading">
          <div>
            <p className="eyebrow">ADMIN WORKFLOW</p>
            <h2 id="admin-workflow-title">Run the site, step by step</h2>
            <p>Prepare content, publish it, then follow up with members and learners.</p>
          </div>
          <span className="admin-workflow-note">Only published or active content appears publicly.</span>
        </div>
        <div className="admin-workflow-grid">
          {workflows.map(({ number, title, description, action, destination, Icon }) => (
            <article className="admin-workflow-card" key={number}>
              <div className="admin-workflow-card-top">
                <span className="admin-workflow-number">{number}</span>
                <span className="admin-workflow-icon"><Icon size={19} aria-hidden="true" /></span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <button type="button" className="admin-workflow-link" onClick={() => onNavigate(destination)}>
                {action} <ArrowRight size={15} aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="admin-chart-grid" aria-label="Website activity">
        <ActivityChart
          title="Monthly enquiries"
          description="Contact and course enquiries received this year"
          items={data?.monthly_enquiries || []}
          accent="purple"
        />
        <ActivityChart
          title="Member registrations"
          description="New member accounts by year"
          items={data?.yearly_members || []}
          accent="blue"
        />
      </section>

      <section className="admin-payment-panel">
        <div className="admin-panel-heading">
          <div>
            <p className="eyebrow">ENROLMENT ACTIVITY</p>
            <h2>Recent payment requests</h2>
          </div>
          <button
            className="outline"
            type="button"
            disabled={loading}
            onClick={() => setRefresh(value => value + 1)}
          >
            Refresh
          </button>
        </div>
        <p className="admin-help">Payment requests and their current status. Revenue is not reported until a payment provider is configured and payments are verified.</p>
        {data?.recent_payments?.length ? (
          <div className="admin-table-scroll">
            <table className="admin-payments-table">
              <thead>
                <tr>
                  <th scope="col">Request</th>
                  <th scope="col">Member</th>
                  <th scope="col">Course</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Provider</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_payments.map(payment => (
                  <tr key={payment.id}>
                    <td>#{payment.id}</td>
                    <td>{payment.billing_name}</td>
                    <td>{payment.course}</td>
                    <td>{payment.currency} {Number(payment.amount).toLocaleString()}</td>
                    <td>{payment.provider}</td>
                    <td><span className={`payment-status status-${payment.status}`}>{payment.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="admin-empty">No payment requests have been recorded yet.</p>
        )}
      </section>
    </div>
  );
}

function ActivityChart({ title, description, items, accent }) {
  const max = Math.max(1, ...items.map(item => item.count));
  const summary = items.map(item => `${item.label}: ${item.count}`).join(", ");

  return (
    <section className="admin-chart-panel">
      <div className="admin-chart-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <span className="admin-chart-total">{items.reduce((sum, item) => sum + item.count, 0)}</span>
      </div>
      <div className={`admin-bar-chart ${accent}`} role="img" aria-label={`${title}. ${summary}`}>
        {items.map(item => (
          <div className="admin-bar-column" key={item.label} title={`${item.label}: ${item.count}`}>
            <span className="admin-bar-value">{item.count || ""}</span>
            <span className="admin-bar-track">
              <span className="admin-bar" style={{ height: `${Math.max(item.count ? 8 : 0, (item.count / max) * 100)}%` }} />
            </span>
            <span className="admin-bar-label">{item.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
