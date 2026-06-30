import { useState, type FormEvent } from "react";
import { useLocation, Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { verifyEmail } from "../api/auth";
import { useAuth } from "../hooks/useAuth";

export default function VerifyEmail() {
  const location = useLocation();
  const { saveAuth } = useAuth();
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const l = lang || "zh";

  const emailFromState = (location.state as { email?: string })?.email || "";
  const [email, setEmail] = useState(emailFromState);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await verifyEmail(email, code);
      saveAuth(data.token, data.user);
      window.location.href = `/${l}/`;
    } catch (err: any) {
      setError(err.response?.data?.error || t("verifyEmail.verifyFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{t("verifyEmail.title")}</h2>
        <p style={{ textAlign: "center", marginBottom: 16, color: "#666", fontSize: 14 }}>
          {t("verifyEmail.subtitle")}
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">{t("verifyEmail.email")}</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="code">{t("verifyEmail.code")}</label>
            <input
              id="code"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              maxLength={6}
              pattern="\d{6}"
              placeholder="000000"
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? t("verifyEmail.verifying") : t("verifyEmail.verify")}
          </button>
        </form>
        <p className="link">
          <Link to={`/${l}/login`}>{t("verifyEmail.backToLogin")}</Link>
        </p>
      </div>
    </div>
  );
}
