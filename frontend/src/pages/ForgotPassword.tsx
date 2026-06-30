import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { forgotPassword, resetPassword } from "../api/auth";

export default function ForgotPassword() {
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const l = lang || "zh";
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSendCode(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await forgotPassword(email);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.error || t("forgotPassword.sendCodeFailed"));
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError(t("forgotPassword.passwordsNotMatch"));
      return;
    }

    if (newPassword.length < 6) {
      setError(t("forgotPassword.passwordTooShort"));
      return;
    }

    setLoading(true);

    try {
      await resetPassword(email, code, newPassword);
      setSuccess(t("forgotPassword.resetSuccess"));
      setTimeout(() => window.location.href = `/${l}/login`, 1500);
    } catch (err: any) {
      setError(err.response?.data?.error || t("forgotPassword.resetFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card">
        <h2>{step === 1 ? t("forgotPassword.title") : t("forgotPassword.resetTitle")}</h2>
        {step === 1 ? (
          <>
            <p style={{ textAlign: "center", marginBottom: 16, color: "#666", fontSize: 14 }}>
              {t("forgotPassword.subtitle")}
            </p>
            <form onSubmit={handleSendCode}>
              <div className="form-group">
                <label htmlFor="email">{t("forgotPassword.email")}</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              {error && <p className="error-message">{error}</p>}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? t("forgotPassword.sending") : t("forgotPassword.sendCode")}
              </button>
            </form>
          </>
        ) : (
          <>
            <p style={{ textAlign: "center", marginBottom: 16, color: "#666", fontSize: 14 }}>
              {t("forgotPassword.codeSentTo")} <strong>{email}</strong>
            </p>
            <form onSubmit={handleResetPassword}>
              <div className="form-group">
                <label htmlFor="code">{t("forgotPassword.code")}</label>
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
              <div className="form-group">
                <label htmlFor="newPassword">{t("forgotPassword.newPassword")}</label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              <div className="form-group">
                <label htmlFor="confirmPassword">{t("forgotPassword.confirmPassword")}</label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>
              {error && <p className="error-message">{error}</p>}
              {success && <p className="success-message">{success}</p>}
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? t("forgotPassword.resetting") : t("forgotPassword.confirmReset")}
              </button>
            </form>
          </>
        )}
        <p className="link">
          <Link to={`/${l}/login`}>{t("forgotPassword.backToLogin")}</Link>
        </p>
      </div>
    </div>
  );
}
