import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import ContentEmptyPreview from "../components/ContentEmptyPreview";

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get("/public/courses").then(r => {
      if (!cancelled) setCourses(r.data.data || []);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load courses. Please try again later.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);
  return (
    <main className="page courses-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">OUR PROGRAMMES</p>
          <h1>Yoga Courses</h1>
          <p>Yuvaa Yoga provides a wide range of courses including officially approved Yoga Alliance courses and Tamil Nadu Sports University affiliated courses.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <p className="content-state" role="status">Loading programmes...</p> : error ? (
            <p className="content-state error" role="alert">{error}</p>
          ) : courses.length ? (
            <div className="grid">
              {courses.map(c => (
                <article key={c.id} className="course-card">
                  {c.image_path ? <img src={c.image_path} alt={c.name} className="course-img" /> : <div className="course-img-placeholder"><span>🧘</span></div>}
                  <div className="course-body">
                    <span className="eyebrow">{c.category || "YOGA PROGRAMME"}</span>
                    <h3>{c.name}</h3>
                    <p>{c.short_description || "Explore this programme."}</p>
                    <div className="course-foot">
                      <span className="price">{Number(c.final_price) > 0 ? `₹${Number(c.final_price).toLocaleString("en-IN")}` : "Contact for pricing"}</span>
                      {Number(c.actual_price) > Number(c.final_price) && Number(c.final_price) > 0 && <span className="old">₹{Number(c.actual_price).toLocaleString("en-IN")}</span>}
                    </div>
                    <Link to={`/courses/${c.slug}`} className="btn btn-primary">View details &rarr;</Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <ContentEmptyPreview
              image="/img/service/3.jpg"
              message="No published courses are available yet. Please check back soon."
            />
          )}
        </div>
      </section>
    </main>
  );
}
