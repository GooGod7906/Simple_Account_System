import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { login } from "../api/auth";
import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const { saveAuth } = useAuth();
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const l = lang || "zh";
  const [loginField, setLoginField] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await login(loginField, password);
      saveAuth(data.token, data.user);
      window.location.href = `/${l}/`;
    } catch (err: any) {
      setError(err.response?.data?.error || t("login.loginFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{t("login.title")}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="login">{t("login.usernameOrEmail")}</label>
            <input
              id="login"
              type="text"
              value={loginField}
              onChange={(e) => setLoginField(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">{t("login.password")}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? t("login.loggingIn") : t("login.login")}
          </button>
        </form>
        <p className="link">
          <Link to={`/${l}/forgot-password`}>{t("login.forgotPassword")}</Link>
        </p>
        <p className="link">
          {t("login.noAccount")} <Link to={`/${l}/register`}>{t("login.register")}</Link>
        </p>
      </div>
    </div>
  );
}
