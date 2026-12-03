import { useEffect, useState } from "react";
import api from "../api";

export default function About() {
  const [categories, setCategories] = useState([]);
  const [contentError, setContentError] = useState("");
  useEffect(() => {
    let cancelled = false;
    api.get("/public/about")
      .then(response => {
        if (!cancelled) {
          setCategories(response.data.data || []);
          setContentError("");
        }
      })
      .catch(error => {
        if (!cancelled) {
          setCategories([]);
          setContentError(error.response?.data?.message || "Live About content is unavailable; showing the reference content.");
        }
      });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="page about-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">ABOUT</p>
          <h1>About Yuvaa Yoga</h1>
          <p>Yuvaa Yoga provides a wide range of courses including officially approved Yoga Alliance courses and Tamil Nadu Sports University affiliated courses, taught by experienced gurus and teachers across Hong Kong, India and Canada.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="about-hero">
            <img src="/img/about/1.jpg" alt="Yuvaa Yoga founder and training" />
            <div>
              <p className="eyebrow">A GLOBAL YOGA COMMUNITY</p>
              <h2>Yoga with purpose, practice and tradition</h2>
              <p>Yuvaa Yoga connects teacher training, wellness, championships and community outreach across Hong Kong, India, China and Canada.</p>
            </div>
          </div>
          {contentError && <p className="muted" role="status">{contentError}</p>}
          {categories.length ? (
            <div className="grid about-grid">
              {categories.map(category => (
                <section className="about-col" key={category.id}>
                  <h3>{category.name}</h3>
                  {category.description && <p>{category.description}</p>}
                  {category.contents.map(content => (
                    <article key={content.id}>
                      {content.image_path && <img src={content.image_path} alt="" loading="lazy" />}
                      <h4>{content.title}</h4>
                      {content.body && <p>{content.body}</p>}
                    </article>
                  ))}
                </section>
              ))}
            </div>
          ) : (
            <div className="grid about-grid">
              <div className="about-col">
                <h3>Our Story</h3>
                <p>Founded by Dr. Yuva Dayalan, Yuvaa Yoga is dedicated to spreading authentic yoga worldwide through teacher training, championships and wellness programmes.</p>
              </div>
              <div className="about-col">
                <h3>Affiliations</h3>
                <p>Yoga Alliance approved courses &bull; Tamil Nadu Sports University affiliated programmes &bull; International Yoga Federation affiliations.</p>
              </div>
              <div className="about-col">
                <h3>Studios</h3>
                <p>Hong Kong &bull; India &bull; Canada</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
