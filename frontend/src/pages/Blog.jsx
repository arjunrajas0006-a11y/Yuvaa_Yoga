import { useEffect, useState } from "react";
import api from "../api";

export default function Blog() {
  const [articles, setArticles] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get("/public/articles").then(r => {
      if (!cancelled) setArticles(r.data.data || []);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load articles.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);
  return (
    <main className="page blog-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">BLOG</p>
          <h1>Latest From The Blog</h1>
          <p>News, articles and updates from Dr. Yuva Dayalan and Yuvaa Yoga.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <p className="content-state" role="status">Loading articles...</p> : error ? (
            <p className="content-state error" role="alert">{error}</p>
          ) : articles.length ? (
            <div className="grid blog-grid">
              {articles.map(a => (
                <article key={a.id} className="blog-card">
                  {a.image ? <img src={a.image} alt={a.title} className="blog-img" /> : <div className="blog-img-placeholder"><span>📰</span></div>}
                  <div className="blog-body">
                    {a.published_at && <span className="date">{new Date(a.published_at).toDateString()}</span>}
                    <h3>{a.title}</h3>
                    <p>{(a.body || "").slice(0, 200)}&hellip;</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="content-state">No articles have been published yet.</p>
          )}
        </div>
      </section>
    </main>
  );
}
