import { BrowserRouter, Routes, Route, Link, Navigate, useParams } from "react-router";
import { useState, useRef, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "./hooks/useAuth";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import UserProfile from "./pages/UserProfile";

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current = i18n.language === "en" ? "en" : "zh";

  function toggle() {
    const next = current === "zh" ? "en" : "zh";
    i18n.changeLanguage(next);
    // Update URL language prefix
    const segments = window.location.pathname.split("/");
    if (segments[1] === "zh" || segments[1] === "en") {
      segments[1] = next;
    } else {
      segments.splice(1, 0, next);
    }
    window.location.pathname = segments.join("/");
  }

  return (
    <button className="lang-switcher" onClick={toggle} title={current === "zh" ? "Switch to English" : "切换到中文"}>
      {current === "zh" ? "中/EN" : "EN/中"}
    </button>
  );
}

function NavSearch() {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`nav-search${expanded ? " nav-search-expanded" : ""}`}>
      <input
        className="nav-search-input"
        type="text"
        placeholder={t("nav.search")}
        onBlur={() => setExpanded(false)}
      />
      <button className="nav-search-btn" onClick={() => setExpanded(true)} aria-label="Search">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.5 10.5L14.5 14.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}

function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const l = lang || "zh";

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleLogout() {
    setShowLogoutConfirm(true);
    setDropdownOpen(false);
  }

  function confirmLogout() {
    logout();
    setShowLogoutConfirm(false);
  }

  const avatarLetter = user?.username?.charAt(0).toUpperCase() || "?";

  return (
    <>
      <nav className="nav">
        <Link to={`/${l}/`} className="nav-brand">{t("nav.brand")}</Link>
        <div className="nav-links">
          <NavSearch />
          <LanguageSwitcher />
          {isAuthenticated ? (
            <div className="nav-avatar-menu" ref={dropdownRef}>
              <button className={`nav-avatar-trigger${dropdownOpen ? " open" : ""}`} onClick={() => setDropdownOpen(!dropdownOpen)}>
                <span className="nav-avatar-circle">
                  {user?.avatar_url?.startsWith("data:image/") ? (
                    <img src={user.avatar_url} alt="" className="nav-avatar-img" />
                  ) : (
                    avatarLetter
                  )}
                </span>
                <span className="nav-avatar-name">{user?.username}</span>
              </button>
              {dropdownOpen && (
                <div className="nav-dropdown">
                  <Link to={`/${l}/profile`} className="nav-dropdown-item" onClick={() => setDropdownOpen(false)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 8C9.65685 8 11 6.65685 11 5C11 3.34315 9.65685 2 8 2C6.34315 2 5 3.34315 5 5C5 6.65685 6.34315 8 8 8Z" stroke="currentColor" strokeWidth="1.2"/><path d="M3 13.5C3 11.0147 5.01472 9 7.5 9H8.5C10.9853 9 13 11.0147 13 13.5V14H3V13.5Z" stroke="currentColor" strokeWidth="1.2"/></svg>
                    {t("nav.profile")}
                  </Link>
                  <div className="nav-dropdown-divider" />
                  <button className="nav-dropdown-item nav-dropdown-item-danger" onClick={handleLogout}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M6 2H4C3.44772 2 3 2.44772 3 3V13C3 13.5523 3.44772 14 4 14H6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/><path d="M11 8H6M11 8L9 6M11 8L9 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    {t("nav.logout")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to={`/${l}/login`}>{t("nav.login")}</Link>
              <Link to={`/${l}/register`}>{t("nav.register")}</Link>
            </>
          )}
        </div>
      </nav>

      {showLogoutConfirm && (
        <div className="modal-overlay" onClick={() => setShowLogoutConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{t("logoutModal.title")}</h3>
            <p>{t("logoutModal.message")}</p>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowLogoutConfirm(false)}>{t("logoutModal.cancel")}</button>
              <button className="btn btn-danger" onClick={confirmLogout}>{t("logoutModal.confirm")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const { t } = useTranslation();
  const { lang } = useParams<{ lang: string }>();
  const l = lang || "zh";

  if (loading) {
    return <div className="container"><p>{t("common.loading")}</p></div>;
  }

  if (!isAuthenticated) {
    return <Navigate to={`/${l}/login`} replace />;
  }

  return <>{children}</>;
}

function LangRedirect() {
  const saved = localStorage.getItem("i18nextLng") || "zh";
  const lang = saved.startsWith("en") ? "en" : "zh";
  return <Navigate to={`/${lang}/`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<LangRedirect />} />
          <Route path="/:lang/*" element={<LangLayout />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

function LangLayout() {
  const { lang } = useParams<{ lang: string }>();
  const { i18n } = useTranslation();

  useEffect(() => {
    if (lang === "zh" || lang === "en") {
      i18n.changeLanguage(lang);
    }
  }, [lang, i18n]);

  if (lang !== "zh" && lang !== "en") {
    return <Navigate to="/zh/" replace />;
  }

  return (
    <>
      <NavBar />
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route path="/user/:uid" element={<UserProfile />} />
        <Route path="*" element={<Navigate to={`/${lang}/`} replace />} />
      </Routes>
    </>
  );
}
