import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import programmes from "../data/programmes";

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
            <>
              <p className="content-state">
                These programme names are listed on the Yuvaa Yoga public website. Contact us to confirm current
                availability, schedule, eligibility and fees. Published programmes in the admin system will appear
                here instead of this reference list.
              </p>
              <div className="grid">
                {programmes.map(programme => (
                  <article key={programme.title} className="course-card">
                    <img src={programme.image} alt="" className="course-img" loading="lazy" decoding="async" />
                    <div className="course-body">
                      <span className="eyebrow">YOGA PROGRAMME</span>
                      <h3>{programme.title}</h3>
                      <p>Contact us for current programme details.</p>
                      <Link to="/contact" className="btn btn-primary">Ask about this programme</Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
