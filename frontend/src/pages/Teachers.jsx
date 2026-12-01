import { useEffect, useState } from "react";
import api from "../api";
import ContentEmptyPreview from "../components/ContentEmptyPreview";

export default function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get("/public/teachers").then(r => {
      if (!cancelled) setTeachers(r.data.data || []);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load teachers.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);
  return (
    <main className="page teachers-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">OUR TEACHERS</p>
          <h1>Gurus &amp; Teachers</h1>
          <p>Learn from experienced guides who carry forward the authentic yoga tradition.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <p className="content-state" role="status">Loading teachers...</p> : error ? (
            <p className="content-state error" role="alert">{error}</p>
          ) : teachers.length ? (
            <div className="grid teachers-grid">
              {teachers.map(t => (
                <article key={t.id} className="teacher-card">
                  {t.image_path ? <img src={t.image_path} alt={t.name} className="teacher-img" /> : <div className="teacher-img-placeholder"><span>👨‍🏫</span></div>}
                  <div className="teacher-body">
                    <h3>{t.name}</h3>
                    <span className="designation">{t.designation}</span>
                    <p>{t.short_description}</p>
                    {t.experience && <p><strong>Experience:</strong> {t.experience}</p>}
                    {t.education && <p><strong>Education:</strong> {t.education}</p>}
                    {t.expertise && <p><strong>Expertise:</strong> {t.expertise}</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <ContentEmptyPreview
              image="/legacy-assets/admin-media/teacher_images/large/teacher_5.jpg"
              message="Teacher profiles will be available soon."
            />
          )}
        </div>
      </section>
    </main>
  );
}
