import { useState } from "react";
import api from "../api";

export default function Contact() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    try {
      await api.post("/public/contact-enquiries", {
        name: form.get("name"), email: form.get("email"), phone: form.get("phone"), message: form.get("message"),
      });
      setMessage("Your message has been received. We will get back to you soon.");
      e.currentTarget.reset();
      setError("");
    } catch (e) { setError(e.response?.data?.message || "Could not send message."); }
  }
  return (
    <main className="page contact-page">
      <section className="section page-header">
        <div className="container">
          <p className="eyebrow">CONTACT</p>
          <h1>Get in Touch</h1>
        </div>
      </section>
      <section className="section">
        <div className="container contact-wrap">
          <div className="contact-info">
            <h3>Yuvaa Yoga</h3>
            <p><strong>Address:</strong> Unit B, 2/F, Season Mansion, 40-48 Tung On Street, Yau Ma Tei, Kowloon, Hong Kong</p>
            <p><strong>Email:</strong> yuvaa@yuvaayoga.com</p>
            <p><strong>Phone:</strong> +852 66285295</p>
            <p><strong>Fax:</strong> +852 28111503</p>
            <div className="social">
              <a href="https://www.facebook.com/yuvaayoga/" target="_blank" rel="noopener noreferrer">Facebook</a>
              <a href="https://www.youtube.com/channel/UCPAQ8eegI06p79NOvmFTxHw" target="_blank" rel="noopener noreferrer">YouTube</a>
            </div>
          </div>
          <div className="contact-form">
            <form className="auth-card" onSubmit={submit}>
              {message && <p className="success">{message}</p>}
              {error && <p className="error">{error}</p>}
              <label>Name <input name="name" required /></label>
              <label>Email <input type="email" name="email" required /></label>
              <label>Phone <input name="phone" /></label>
              <label>Message <textarea name="message" required /></label>
              <button className="button full">Send Message</button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
