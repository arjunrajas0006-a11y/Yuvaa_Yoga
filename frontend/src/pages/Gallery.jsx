import { useEffect, useState } from "react";
import api from "../api";

const galleryImageNumbers = [
  ...Array.from({ length: 59 }, (_, index) => index + 1),
  ...Array.from({ length: 60 }, (_, index) => index + 62),
];

const fallbackCategory = {
  id: "site-gallery",
  name: "Yuvaa Yoga Moments",
  items: galleryImageNumbers.map(number => ({
    id: `site-gallery-${number}`,
    image_path: `/img/gallery/${number}.jpg`,
  })),
};

export default function Gallery() {
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get("/public/gallery").then(r => {
      if (!cancelled) setCategories(r.data.data || []);
    }).catch(e => {
      if (!cancelled) setError(e.response?.data?.message || "Could not load gallery.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);
  const categoriesWithItems = categories.filter(category => category.items?.length);
  const displayedCategories = categoriesWithItems.length ? categoriesWithItems : [fallbackCategory];
  return (
    <main className="page gallery-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">GALLERY</p>
          <h1>Photo Gallery</h1>
          <p>Moments from Yuvaa Yoga events, championships and workshops around the world.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {loading ? <p className="content-state" role="status">Loading gallery...</p> : error ? (
            <p className="content-state error" role="alert">{error}</p>
          ) : displayedCategories.map(cat => (
            <section key={cat.id} className="gallery-category">
              <h2>{cat.name}</h2>
              <div className="grid gallery-grid">
                {cat.items.map(item => (
                  <figure key={item.id} className="gallery-item">
                    <img
                      src={item.image_path}
                      alt={item.title || `${cat.name} photo`}
                      className="img-responsive"
                      loading="lazy"
                      decoding="async"
                    />
                    {item.title && <figcaption>{item.title}</figcaption>}
                  </figure>
                ))}
              </div>
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}
