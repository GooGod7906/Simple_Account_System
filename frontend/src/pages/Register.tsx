import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { register } from "../api/auth";

export default function Register() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const l = lang || "zh";
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(username, email, password);
      navigate(`/${l}/verify`, { state: { email } });
    } catch (err: any) {
      setError(err.response?.data?.error || t("register.registerFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{t("register.title")}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">{t("register.username")}</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              maxLength={50}
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">{t("register.email")}</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">{t("register.password")}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? t("register.registering") : t("register.register")}
          </button>
        </form>
        <p className="link">
          {t("register.hasAccount")} <Link to={`/${l}/login`}>{t("register.login")}</Link>
        </p>
      </div>
    </div>
  );
}
