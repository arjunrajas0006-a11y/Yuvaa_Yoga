import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api";

const profileFields = [
  ["full_name", "Full name", "text"],
  ["email", "Email address", "email"],
  ["phone", "Phone number", "tel"],
  ["gender", "Gender", "text"],
  ["language", "Preferred language", "text"],
  ["country", "Country", "text"],
  ["profile_image", "Profile image path", "text"],
];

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
      const response = await api.patch("/member/profile", values);
      setValues(response.data.data);
      setMessage("Profile updated.");
    } catch (e) {
      setError(e.response?.data?.message || "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!values) return <main className="section page"><div className="container">
    {error ? <p className="error" role="alert">{error}</p> : <p className="muted" role="status">Loading your profile…</p>}
    <Link className="member-back-link" to="/dashboard"><ArrowLeft size={16} aria-hidden="true" /> Back to my dashboard</Link>
  </div></main>;
  return (
    <main className="page profile-page">
      <section className="section page-header"><div className="container">
        <p className="eyebrow">MEMBER ACCOUNT</p>
        <h1>Your profile</h1>
        <p>Keep your contact details and learning preferences up to date.</p>
        <Link className="member-back-link" to="/dashboard"><ArrowLeft size={16} aria-hidden="true" /> Back to my dashboard</Link>
      </div></section>
      <section className="section"><div className="container">
        <form className="auth-card profile-card" onSubmit={save}>
          {message && <p className="success" role="status">{message}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          {profileFields.map(([field, label, type]) => (
            <label key={field}>{label}
              <input name={field} type={type} autoComplete={field === "full_name" ? "name" : field === "email" ? "email" : field === "phone" ? "tel" : undefined}
                value={values[field] || ""} readOnly={field === "email"}
                onChange={e => setValues(previous => ({ ...previous, [field]: e.target.value }))} />
              {field === "email" && <small>Email changes must be handled by the site team.</small>}
            </label>
          ))}
          <div className="profile-form-actions">
            <button className="button" type="submit" disabled={saving}>{saving ? "Saving changes..." : "Save profile"}</button>
            <Link className="outline" to="/dashboard">Cancel</Link>
          </div>
        </form>
      </div></section>
    </main>
  );
}
