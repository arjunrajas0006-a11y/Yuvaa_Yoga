import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, LogIn, Phone, Mail, MapPin, Facebook, Youtube, Instagram, ArrowLeft } from "lucide-react";

const ABOUT_SUB = [
  { label: "Aboutus", to: "/about" },
  { label: "Gurus & Teachers", to: "/teachers" },
  { label: "Tamil Nadu Affiliation", to: "/about" },
  { label: "Yuvaa Yoga", to: "/about" },
  { label: "Asanas", to: "/about" },
  { label: "Pranayama", to: "/about" },
  { label: "Bhandas", to: "/about" },
  { label: "Kriyas", to: "/about" },
  { label: "Mudharas", to: "/about" },
  { label: "Runner's Yoga", to: "/about" },
  { label: "Kalari Yoga", to: "/about" },
  { label: "Golf Yoga", to: "/about" },
  { label: "Badminton Yoga", to: "/about" },
  { label: "Studios", to: "/about" },
  { label: "Hong Kong", to: "/about" },
  { label: "India", to: "/about" },
  { label: "Canada", to: "/about" },
];

const COURSES_SUB = [
  "MSc In Yoga", "P.G Diploma in Yoga", "Diploma in Yoga", "Certificate in Yoga",
  "RYS 300 hr Yoga Certification", "RYS 200 hr Yoga Certification", "Pre-Natal Yoga",
  "Sports Yoga", "Dual Certificate Program", "Children's Yoga (RCYT)", "Ayurveda & Yoga Course",
];

const YUVA_TRUST_SUB = ["Events", "Festival", "Workshops", "Yoga Championship"];
const DR_YUVA_SUB = ["Gallery", "Press Articles", "Video", "Blog"];
const MEDIA_SUB = ["Videos & Downloads", "Photo Gallery", "Press Articles"];

export function Header({ user, authLoading = false, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();
  const headerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("");
  const hidePublicNavigation = Boolean(user) || authLoading;
  const handleLogout = () => { onLogout(); navigate("/"); };
  function handleBack() {
    const historyIndex = window.history.state?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
    else navigate("/");
  }

  useEffect(() => {
    setOpen(false);
    setActiveMenu("");
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, [location.pathname]);

  useEffect(() => {
    function dismissMenu(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setActiveMenu("");
        setOpen(false);
      }
    }
    function dismissOnEscape(event) {
      if (event.key === "Escape") {
        setActiveMenu("");
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", dismissMenu);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissMenu);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, []);

  function closeMenus() {
    setOpen(false);
    setActiveMenu("");
  }

  return (
    <>
      <div className="topbar">
        <div className="container">
          <div className="topbar-left">
            <p><MapPin size={16} /> Unit B, 2/F, Season Mansion, 40-48 Tung On Street, Yau Ma Tei, Kowloon, Hong Kong</p>
          </div>
          <div className="topbar-right">
            <div className="topbar-contact"><a href="tel:+85266285295"><Phone size={16} /> +852 66285295</a></div>
            <div className="topbar-contact"><a href="mailto:yuvaa@yuvaayoga.com"><Mail size={16} /> yuvaa@yuvaayoga.com</a></div>
            <div className="topbar-social">
              <span className="follow">Follow us on</span>
              <a href="https://www.facebook.com/yuvaayoga/" target="_blank" rel="noopener noreferrer"><Facebook size={16} /></a>
              <a href="https://www.youtube.com/channel/UCPAQ8eegI06p79NOvmFTxHw" target="_blank" rel="noopener noreferrer"><Youtube size={16} /></a>
              <a href="#" target="_blank" rel="noopener noreferrer"><Instagram size={16} /></a>
            </div>
          </div>
        </div>
      </div>

      <header className="header" ref={headerRef}>
        <div className="container">
          <div className={`header-inner ${hidePublicNavigation ? "portal-header-inner" : ""}`}>
            <Link className="brand" to="/">
              <img src="/img/logo.png" alt="Yuvaa Yoga" className="brand-img" />
            </Link>
            {!hidePublicNavigation && (
              <>
                <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="primary-navigation">
                  Menu <span className="bars"><em></em><em></em><em></em></span>
                </button>
                <nav id="primary-navigation" className={`main-nav ${open ? "open" : ""}`} onClick={event => {
                  if (event.target instanceof Element && event.target.closest("a")) closeMenus();
                }}>
              <ul className="nav-list">
                <li><Link to="/" className={open ? "" : "close-nav"}>Home</Link></li>
                <li className={`dropdown ${activeMenu === "about" ? "active-menu" : ""}`} onMouseLeave={() => setActiveMenu("")}>
                  <button className="dropdown-toggle" aria-haspopup="true" aria-expanded={activeMenu === "about"} onClick={() => setActiveMenu(activeMenu === "about" ? "" : "about")}>About <span className="angle">▾</span></button>
                  <ul className="dropdown-menu mega">
                    <li>
                      <div className="mega-col"><h5>Aboutus</h5>
                        {ABOUT_SUB.slice(0, 4).map((item, i) => <Link key={i} to={item.to} onClick={closeMenus}>{item.label}</Link>)}
                      </div>
                      <div className="mega-col"><h5>Yuvaa Yoga</h5>
                        {ABOUT_SUB.slice(4, 13).map((item, i) => <Link key={i} to={item.to} onClick={closeMenus}>{item.label}</Link>)}
                      </div>
                      <div className="mega-col"><h5>Studios</h5>
                        {ABOUT_SUB.slice(13).map((item, i) => <Link key={i} to={item.to} onClick={closeMenus}>{item.label}</Link>)}
                      </div>
                    </li>
                  </ul>
                </li>
                <li className={`dropdown ${activeMenu === "trust" ? "active-menu" : ""}`} onMouseLeave={() => setActiveMenu("")}>
                  <button className="dropdown-toggle" aria-haspopup="true" aria-expanded={activeMenu === "trust"} onClick={() => setActiveMenu(activeMenu === "trust" ? "" : "trust")}>Yuvaa Trust <span className="angle">▾</span></button>
                  <ul className="dropdown-menu">
                    {YUVA_TRUST_SUB.map((item, i) => <li key={i}><Link to="/events" className="close-nav">{item}</Link></li>)}
                  </ul>
                </li>
                <li className={`dropdown ${activeMenu === "yuva" ? "active-menu" : ""}`} onMouseLeave={() => setActiveMenu("")}>
                  <button className="dropdown-toggle" aria-haspopup="true" aria-expanded={activeMenu === "yuva"} onClick={() => setActiveMenu(activeMenu === "yuva" ? "" : "yuva")}>DR Yuva Dayalan <span className="angle">▾</span></button>
                  <ul className="dropdown-menu">
                    {DR_YUVA_SUB.map((item, i) => <li key={i}><Link to={item === "Gallery" ? "/gallery" : item === "Video" ? "/resources" : "/blog"} className="close-nav">{item}</Link></li>)}
                  </ul>
                </li>
                <li className={`dropdown ${activeMenu === "courses" ? "active-menu" : ""}`} onMouseLeave={() => setActiveMenu("")}>
                  <button className="dropdown-toggle" aria-haspopup="true" aria-expanded={activeMenu === "courses"} onClick={() => setActiveMenu(activeMenu === "courses" ? "" : "courses")}>Courses <span className="angle">▾</span></button>
                  <ul className="dropdown-menu courses-menu">
                    {COURSES_SUB.map((item, i) => <li key={i}><Link to="/courses" className="close-nav">{item}</Link></li>)}
                  </ul>
                </li>
                <li className={`dropdown ${activeMenu === "media" ? "active-menu" : ""}`} onMouseLeave={() => setActiveMenu("")}>
                  <button className="dropdown-toggle" aria-haspopup="true" aria-expanded={activeMenu === "media"} onClick={() => setActiveMenu(activeMenu === "media" ? "" : "media")}>Media <span className="angle">▾</span></button>
                  <ul className="dropdown-menu">
                    {MEDIA_SUB.map((item, i) => <li key={i}><Link to={item === "Photo Gallery" ? "/gallery" : item === "Press Articles" ? "/blog" : "/resources"} className="close-nav">{item}</Link></li>)}
                  </ul>
                </li>
                <li><Link to="/tests" className="online-test close-nav"><span className="btn-online-test">Online Test</span></Link></li>
                <li><Link to="/contact" className="close-nav">Contact</Link></li>
              </ul>
                </nav>
              </>
            )}
            <div className="auth-links">
              {authLoading ? (
                <span className="auth-pending" role="status">Checking session...</span>
              ) : !user ? (
                <>
                  <Link to="/register" className="text-link">Register</Link>
                  <Link to="/login" className="button small"><LogIn size={14} /> Login</Link>
                </>
              ) : (
                <>
                  {location.pathname !== "/" && <button type="button" className="portal-back-button" onClick={handleBack}><ArrowLeft size={16} aria-hidden="true" /><span>Back</span></button>}
                  <Link to={user.role === "admin" ? "/admin" : "/dashboard"} className="text-link">
                    {user.role === "admin" ? "Admin" : "My account"}
                  </Link>
                  <button className="nav-logout" onClick={handleLogout}><LogOut size={16} /> Logout</button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
