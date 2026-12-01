import { useEffect, useState } from "react";
import api from "../api";

export default function Resources() {
  const [videos, setVideos] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.get("/public/videos"), api.get("/public/downloads")])
      .then(([videoResponse, downloadResponse]) => {
        if (cancelled) return;
        setVideos(videoResponse.data.data || []);
        setDownloads(downloadResponse.data.data || []);
      })
      .catch(e => {
        if (!cancelled) setError(e.response?.data?.message || "Could not load videos and downloads.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="page resources-page">
      <section className="section page-header">
        <div className="container"><p className="eyebrow">LEARN & EXPLORE</p><h1>Yoga Resources</h1></div>
      </section>
      <section className="section">
        <div className="container">
          {loading && <p className="content-state" role="status">Loading resources...</p>}
          {!loading && error && <p className="content-state error" role="alert">{error}</p>}
          <section className="resource-section">
            <h2>Videos</h2>
            {!loading && !error && videos.length ? <div className="grid">
              {videos.map(video => (
                <article className="blog-card" key={video.id}>
                  {video.thumbnail && <img className="blog-img" src={video.thumbnail} alt="" />}
                  <div className="blog-body"><span className="eyebrow">{video.category}</span><h3>{video.title}</h3>
                    <a className="button" href={video.youtube_url} target="_blank" rel="noopener noreferrer">Watch video</a>
                  </div>
                </article>
              ))}
            </div> : !loading && !error && <p className="content-state">No videos have been published yet.</p>}
          </section>
          <section className="resource-section">
            <h2>Downloads</h2>
            {!loading && !error && downloads.length ? <div className="resource-download-list">
              {downloads.map(item => (
                <article className="resource-download" key={item.id}>
                  <div><h3>{item.name}</h3><p>{item.description}</p></div>
                  <a className="outline" href={item.file_key} target="_blank" rel="noopener noreferrer">Open file</a>
                </article>
              ))}
            </div> : !loading && !error && <p className="content-state">No downloads have been published yet.</p>}
          </section>
        </div>
      </section>
    </main>
  );
}
