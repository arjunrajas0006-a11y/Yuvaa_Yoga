import { useEffect, useState } from "react";
import api from "../api";

export default function Profile() {
  const [values, setValues] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/member/profile")
      .then(response => setValues(response.data.data))
      .catch(e => setError(e.response?.data?.message || "Could not load your profile."));
  }, []);

  async function save(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);
    try {
      await api.patch("/member/profile", values);
      setMessage("Profile updated.");
    } catch (e) {
      setError(e.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!values) return <main className="section page">{error ? <p className="error">{error}</p> : <p className="muted">Loading profile…</p>}</main>;
  return (
    <main className="auth-wrap">
      <form className="auth-card" onSubmit={save}>
        <p className="eyebrow">MEMBER PROFILE</p><h1>Your details</h1>
        {message && <p className="success">{message}</p>}
        {error && <p className="error">{error}</p>}
        {["full_name", "email", "phone", "gender", "language", "country", "profile_image"].map(field => (
          <label key={field}>{field.replaceAll("_", " ")}
            <input value={values[field] || ""} readOnly={field === "email"}
              onChange={e => setValues(previous => ({ ...previous, [field]: e.target.value }))} />
          </label>
        ))}
        <button className="button" type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
      </form>
    </main>
  );
}
