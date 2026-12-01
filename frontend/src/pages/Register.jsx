import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api";

export default function Register({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ full_name: "", email: "", password: "", phone: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api.post("/auth/register", values);
      sessionStorage.setItem("yuvaa_access_token", r.data.access_token);
      onLogin(r.data.user);
      const requestedPath = location.state?.from?.pathname;
      const safeRequestedPath = typeof requestedPath === "string" && requestedPath.startsWith("/") && !requestedPath.startsWith("//") && requestedPath !== "/admin";
      navigate(safeRequestedPath ? requestedPath : "/dashboard", { replace: true });
    } catch (e) { setError(e.response?.data?.message || "Registration failed."); } finally { setBusy(false); }
  }
  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>Join Yuvaa Yoga</h1>
        <p className="eyebrow">CREATE MEMBER ACCOUNT</p>
        <label>Full name <input name="full_name" autoComplete="name" maxLength={160} required value={values.full_name} onChange={e => setValues({ ...values, full_name: e.target.value })} /></label>
        <label>Email address <input name="email" type="email" autoComplete="email" maxLength={190} required value={values.email} onChange={e => setValues({ ...values, email: e.target.value })} /></label>
        <label>Phone <input name="phone" type="tel" autoComplete="tel" maxLength={30} value={values.phone} onChange={e => setValues({ ...values, phone: e.target.value })} /></label>
        <label>Password <input name="password" type="password" autoComplete="new-password" minLength={10} required value={values.password} onChange={e => setValues({ ...values, password: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="button full" disabled={busy}>{busy ? "Creating account..." : "Create account"}</button>
        <p className="auth-switch">Already have an account? <Link to="/login" state={location.state}>Sign in here</Link></p>
      </form>
    </main>
  );
}
