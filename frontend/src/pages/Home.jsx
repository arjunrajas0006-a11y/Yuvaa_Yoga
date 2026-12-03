import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import programmes from "../data/programmes";

const screenImages = [3, 2, 1, 4].map(n => `/img/screen/${n}.jpeg`);

const recent = [
  { img: "/img/resources/1.jpg", title: "VI th International Yoga Championship", link: "#" },
  { img: "/img/resources/2.jpg", title: "Yuvaa Yoga in International Yoga Championship", link: "#" },
  { img: "/img/resources/3.jpg", title: "Training & Certifying International Yoga Juries with WSYF - China", link: "#" },
  { img: "/img/resources/4.jpg", title: "YUVAA YOGA in Kumbha Mela - HARIDWAR", link: "#" },
  { img: "/img/resources/5.jpg", title: "International Yoga Festival - Rishikesh", link: "#" },
  { img: "/img/resources/6.jpg", title: "Dr Yuva Dayalan & Yuvaa Yoga In Chinese New Year Parade", link: "#" },
  { img: "/img/resources/7.jpg", title: "Upcoming Event - International Yoga Festival at Rishikesh", link: "#" },
  { img: "/img/resources/8.jpg", title: "Yuva at IndoChina Yoga Festival 2015 - Jageshwar", link: "#" },
  { img: "/img/resources/yogaworldrecordindia.jpg", title: "Yoga World Record India", link: "#" },
  { img: "/img/resources/yogaworldrecordhongkong.jpg", title: "Yoga World Record Hong Kong", link: "#" },
  { img: "/img/resources/yogaworldchampisionchiphongkong.jpg", title: "Yoga World Championship Hong Kong", link: "#" },
  { img: "/img/resources/yogaworldchampionshipindia.jpg", title: "Yoga World Championship India", link: "#" },
  { img: "/img/resources/guinnesworldrecordindia.jpg", title: "Guinness Yoga World Record India", link: "#" },
  { img: "/img/resources/guinnesworldrecordhongkong.jpg", title: "Guinness Yoga World Record Hong Kong", link: "#" },
  { img: "/img/resources/yogaworldfestivelchina.jpg", title: "Indo China Yoga World Festival", link: "#" },
  { img: "/img/resources/yogachampionshipchina.jpg", title: "International yoga Championship - China", link: "#" },
  { img: "/img/resources/internationaldayofyoga.jpg", title: "International Day of Yoga Hong Kong", link: "#" },
];

const blog = [
  { img: "/img/timeline/1.png", title: "Dr.Yuva Dayalan", date: "Jul 26th, 2017", body: "Dr.Yuva Dayalan Honoured with Phd Degree by Honorable Governor in India", link: "#" },
  { img: "/img/timeline/2.png", title: "Teaching Chinese Yoga", date: "Jul 26th, 2017", body: "Dr.Yuva Dayalan addressing & Teaching Chinese Yoga teachers in Beijing yoga conference", link: "#" },
  { img: "/img/timeline/3.png", title: "Yuva School", date: "Jul 26th, 2017", body: "Yuva School of yoga valedictory ceremony for university students", link: "#" },
];

const clients = [
  { src: "/img/clients/1.png", name: "RTHK" },
  { src: "/img/clients/2.png", name: "Hot Yoga" },
  { src: "/img/clients/3.png", name: "SPARRC Institute" },
  { src: "/img/clients/4.png", name: "Dayal Sports Academy" },
  { src: "/img/clients/5.png", name: "Gopichand Badminton Academy" },
  { src: "/img/clients/6.png", name: "Gubao Badminton Communication Academy" },
];

export default function Home() {

  const [data, setData] = useState({ featured_courses: [], sliders: [], teachers: [], testimonials: [] });
  const [apiError, setApiError] = useState("");
  const coursesTrackRef = useRef(null);
  useEffect(() => {
    api.get("/public/home").then(r => setData(r.data.data || {}))
      .catch(() => setApiError("Live course and homepage content is unavailable; showing the local reference content."));
  }, []);
  const featuredCourses = data.featured_courses?.length
    ? data.featured_courses.map(course => ({ img: course.image_path || "/img/home/1.jpg", title: course.name, link: `/courses/${course.slug}` }))
    : programmes.map(programme => ({ img: programme.image, title: programme.title, link: "/courses" }));
  const displayedClients = data.clients?.length
    ? data.clients.map(client => ({ src: client.logo_path, name: client.name, website_url: client.website_url }))
    : clients;
  const heroImage = data.sliders?.[0]?.image_path || "/img/slider/01/1.jpg";
  function scrollCourses(direction) {
    coursesTrackRef.current?.scrollBy({
      left: direction * (window.innerWidth < 700 ? 224 : 448),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <>
      <section className="home-slider">
        <div className="home-carousel">
          <div className="item">
            <img src={heroImage} className="img-responsive" alt="Yuvaa Yoga" />
            <div className="hero-overlay">
              <p className="hero-location">HONG KONG · INDIA · CANADA</p>
              <h1>Practice with purpose.<br /><em>Grow with grace.</em></h1>
              <p>Authentic yoga education, teacher training and wellness programmes for every stage of life.</p>
              <div className="hero-actions">
                <Link to="/courses" className="button hero-primary">Explore programmes</Link>
                <Link to="/about" className="outline hero-outline">Discover Yuvaa Yoga</Link>
              </div>
              <small>Begin where you are. Learn under experienced teachers.</small>
            </div>
          </div>
        </div>
      </section>

      <section className="intro-section">
        <div className="container intro-grid">
          <div className="intro-heading">
            <p className="eyebrow">YUVAA YOGA</p>
            <h2>A simple path to balance, knowledge and wellbeing</h2>
          </div>
          <div className="intro-copy">
            <p>Yuvaa Yoga offers structured programmes inspired by traditional practice and contemporary teaching. Study yoga, train as a teacher and take part in international yoga events with confidence.</p>
          </div>
        </div>
      </section>

      <section className="home-content padding-top-60 padding-bottom-60">
        <div className="container">
          {apiError && <p className="muted">{apiError}</p>}
          <div className="section-head text-center margin-bottom-40">
            <h3 className="h2">Yuva Yoga APP</h3>
            <div className="app-screens">{screenImages.map((src, i) => <img key={i} src={src} alt="Yuva Yoga App" className="app-screen" />)}</div>
          </div>
          <div className="section-head text-center margin-bottom-30">
            <h3 className="h2">Yuvaa Yoga Courses</h3>
            <p>Yuvaa Yoga provides a wide range of courses including officially approved Yoga Alliance courses and Tamil Nadu Sports University affiliated courses. Click the links below to learn more about each course and apply.</p>
          </div>
          <div className="home-carousel3-wrap">
            <div className="home-carousel3" ref={coursesTrackRef}>
              {featuredCourses.map((c, i) => (
                <div key={i} className="item">
                  <article className="course-item text-center">
                    <img src={c.img} className="img-responsive" alt={c.title} />
                    <h4><Link to={c.link}>{c.title}</Link></h4>
                    <div className="margin-bottom-15"></div>
                    <Link to={c.link} className="btn btn-primary btn-md">Read More &amp; Apply</Link>
                  </article>
                </div>
              ))}
            </div>
            <button type="button" className="prev6" aria-label="Scroll courses left" onClick={() => scrollCourses(-1)}><i className="arrow" aria-hidden="true">&#10094;</i></button>
            <button type="button" className="next6" aria-label="Scroll courses right" onClick={() => scrollCourses(1)}><i className="arrow" aria-hidden="true">&#10095;</i></button>
          </div>
        </div>
      </section>

      <section className="resources padding-bottom-60">
        <div className="container">
          <div className="section-head text-center margin-bottom-40">
            <h3 className="h2">Recent Activity</h3>
          </div>
          <div className="row">
            {recent.map((r, i) => (
              <div key={i} className="col resource-item text-center">
                <div className="thumb"><img src={r.img} className="img-responsive" alt={r.title} /></div>
                <p>{r.title}</p>
                <a href={r.link} className="btn btn-default btn-md">Read More</a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="timeline-content bg-gray padding-vertical-60">
        <div className="container">
          <div className="section-head text-center margin-bottom-40">
            <h3 className="h2">Latest From The Blog</h3>
          </div>
          <ul className="timeline">
            {blog.map((b, i) => (
              <li key={i} className={i % 2 === 1 ? "timeline-inverted" : ""}>
                <div className="timeline-image"><img className="img-circle img-responsive" src={b.img} alt={b.title} /></div>
                <div className="timeline-panel">
                  <div className="timeline-heading"><h4>{b.title} <span>{b.date}</span></h4></div>
                  <div className="timeline-body"><p>{b.body}</p><div className="margin-bottom-25"></div><a href={b.link} className="btn btn-primary btn-md">Read more</a></div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="clients padding-vertical-60">
        <div className="container text-center">
          <div className="section-head text-center margin-bottom-40">
            <h3 className="h2">Our Clients</h3>
          </div>
          <div className="clients-row">
            {displayedClients.map(client => (
              <div key={client.name} className="client-col">
                {client.website_url ? (
                  <a href={client.website_url} target="_blank" rel="noopener noreferrer">
                    <img src={client.src} alt={client.name} loading="lazy" />
                  </a>
                ) : <img src={client.src} alt={client.name} loading="lazy" />}
              </div>
            ))}
          </div>
        </div>
      </section>
      {data.partners?.length > 0 && <section className="clients padding-vertical-60">
        <div className="container text-center">
          <div className="section-head text-center margin-bottom-40">
            <h3 className="h2">Our Partners</h3>
          </div>
          <div className="clients-row">
            {data.partners.map(partner => (
              <div key={partner.id} className="client-col">
                {partner.website_url ? (
                  <a href={partner.website_url} target="_blank" rel="noopener noreferrer">
                    <img src={partner.logo_path} alt={partner.name} loading="lazy" />
                  </a>
                ) : <img src={partner.logo_path} alt={partner.name} loading="lazy" />}
              </div>
            ))}
          </div>
        </div>
      </section>}
    </>
  );
}
