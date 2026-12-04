import { useEffect, useState } from "react";
import { Link, Navigate, Routes, Route, useLocation, useNavigate } from "react-router-dom";
import api from "./api";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import MemberPortalLayout from "./components/MemberPortalLayout";
import Home from "./pages/Home";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Teachers from "./pages/Teachers";
import Gallery from "./pages/Gallery";
import Events from "./pages/Events";
import Blog from "./pages/Blog";
import Contact from "./pages/Contact";
import About from "./pages/About";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Admin from "./pages/Admin";
import Resources from "./pages/Resources";
import Tests from "./pages/Tests";
import Profile from "./pages/Profile";

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(sessionStorage.getItem("yuvaa_access_token")));
  const [authError, setAuthError] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!sessionStorage.getItem("yuvaa_access_token")) {
      setAuthLoading(false);
      return;
    }
    api.get("/auth/me")
      .then(r => setUser(r.data.user))
      .catch(e => {
        const status = e.response?.status;
        if ([401, 403, 404, 422].includes(status)) {
          sessionStorage.removeItem("yuvaa_access_token");
        } else {
          setAuthError("We could not verify your saved session. Check the connection, then sign in again.");
        }
      })
      .finally(() => setAuthLoading(false));
  }, []);
  function handleLogin(nextUser) {
    setUser(nextUser);
    setAuthError("");
  }
  function logout() {
    sessionStorage.removeItem("yuvaa_access_token");
    setUser(null);
    setAuthError("");
    navigate("/");
  }
  const isAdminRoute = location.pathname.replace(/\/+$/, "") === "/admin";
  const normalizedPath = location.pathname.replace(/\/+$/, "");
  const isMemberWorkspace = user?.role === "member" && ["/dashboard", "/tests", "/profile"].includes(normalizedPath);
  const hideSiteChrome = isAdminRoute || isMemberWorkspace;
  return (
    <>
      {!hideSiteChrome && <Header user={user} authLoading={authLoading} onLogout={logout} />}
      {authError && !hideSiteChrome && <div className="container"><p className="error" role="alert">{authError} <Link to="/login">Sign in</Link></p></div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:slug" element={<CourseDetail user={user} authLoading={authLoading} />} />
        <Route path="/teachers" element={<Teachers />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/events" element={<Events />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account...</p></main>
            : user ? <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />
              : <Login onLogin={handleLogin} />
        } />
        <Route path="/register" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account...</p></main>
            : user ? <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />
              : <Register onLogin={handleLogin} />
        } />
        <Route path="/dashboard" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account…</p></main>
            : user?.role === "member" ? <MemberPortalLayout user={user} onLogout={logout}><Dashboard user={user} /></MemberPortalLayout>
              : user ? <Dashboard user={user} /> : <AuthRedirect />
        } />
        <Route path="/tests" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account…</p></main>
            : user?.role === "member" ? <MemberPortalLayout user={user} onLogout={logout}><Tests /></MemberPortalLayout>
              : user?.role === "admin" ? <Navigate to="/admin" replace /> : user ? <Tests /> : <AuthRedirect />
        } />
        <Route path="/profile" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account…</p></main>
            : user?.role === "member" ? <MemberPortalLayout user={user} onLogout={logout}><Profile /></MemberPortalLayout>
              : user?.role === "admin" ? <Navigate to="/admin" replace /> : user ? <Profile /> : <AuthRedirect />
        } />
        <Route path="/admin" element={
          authLoading ? <main className="section page"><p className="muted">Checking your account…</p></main>
            : user?.role === "admin" ? <Admin user={user} onLogout={logout} /> : user ? <Navigate to="/dashboard" replace /> : <AuthRedirect />
        } />
        <Route path="*" element={<main className="section page"><h1>Page not found</h1><Link to="/">Return home</Link></main>} />
      </Routes>
      {!hideSiteChrome && <Footer />}
    </>
  );
}

function AuthRedirect() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location }} />;
}
