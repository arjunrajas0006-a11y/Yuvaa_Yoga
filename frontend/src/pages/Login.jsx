import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../api";

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const r = await api.post("/auth/login", { email: values.email, password: values.password });
      sessionStorage.setItem("yuvaa_access_token", r.data.access_token);
      onLogin(r.data.user);
      const requestedPath = location.state?.from?.pathname;
      const safeRequestedPath = typeof requestedPath === "string" && requestedPath.startsWith("/") && !requestedPath.startsWith("//");
      const destination = safeRequestedPath && (requestedPath !== "/admin" || r.data.user.role === "admin")
        ? requestedPath
        : r.data.user.role === "admin" ? "/admin" : "/dashboard";
      navigate(destination, { replace: true });
    } catch (e) { setError(e.response?.data?.message || "Login failed."); } finally { setBusy(false); }
  }
  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={submit}>
        <h1>Welcome back</h1>
        <p className="eyebrow">MEMBER &amp; ADMIN ACCESS</p>
        <p className="muted">Members register here. Administrators sign in with an account created by the site owner.</p>
        <label>Email address <input name="email" type="email" autoComplete="username" required value={values.email} onChange={e => setValues({ ...values, email: e.target.value })} /></label>
        <label>Password <input name="password" type="password" autoComplete="current-password" required value={values.password} onChange={e => setValues({ ...values, password: e.target.value })} /></label>
        {error && <p className="error">{error}</p>}
        <button className="button full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        <p className="auth-switch">Don't have an account? <Link to="/register" state={location.state}>Register here</Link></p>
      </form>
    </main>
  );
}
