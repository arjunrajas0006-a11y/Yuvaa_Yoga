import { useEffect, useState } from "react";
import api from "../api";
import ContentEmptyPreview from "../components/ContentEmptyPreview";

export default function Events() {
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get("/public/events").then(r => {
      if (!cancelled) setEvents(r.data.data || []);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load events.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);
  return (
    <main className="page events-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">YUVAA TRUST</p>
          <h1>Events &amp; Championships</h1>
          <p>International yoga festivals, championships and upcoming events.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <p className="content-state" role="status">Loading events...</p> : error ? (
            <p className="content-state error" role="alert">{error}</p>
          ) : events.length ? (
            <div className="grid events-grid">
              {events.map(ev => (
                <article key={ev.id} className="event-card">
                  {ev.images?.[0] ? <img src={ev.images[0]} alt={ev.name} className="event-img" /> : <div className="event-img-placeholder"><span>📅</span></div>}
                  <div className="event-body">
                    <h3>{ev.name}</h3>
                    {ev.event_date && <p><strong>Date:</strong> {new Date(ev.event_date).toDateString()}</p>}
                    <p>{ev.description}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <ContentEmptyPreview
              image="/img/gallery/1.jpg"
              message="No events are scheduled yet. Please check back soon."
            />
          )}
        </div>
      </section>
    </main>
  );
}
