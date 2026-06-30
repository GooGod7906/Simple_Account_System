import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { getMe, updateMe, uploadAvatar, requestEmailChange, confirmEmailChange } from "../api/user";
import type { User } from "../types";

const GENDER_KEY_MAP: Record<string, string> = {
  "男": "common.genderMale",
  "女": "common.genderFemale",
  "未知": "common.genderUnknown",
};

function genderDisplay(g: string | null | undefined, t: (k: string) => string): string {
  if (!g || g === "未知") return "";
  const key = GENDER_KEY_MAP[g];
  return key ? t(key) : g;
}

function birthdayDisplay(b: string | null | undefined, t: (k: string, opts?: any) => string): string {
  if (!b) return "";
  const parts = b.split("-");
  if (parts.length === 3) {
    return t("common.birthdayFormat", { year: parseInt(parts[0]), month: parseInt(parts[1]), day: parseInt(parts[2]) });
  }
  return b;
}

const NOW_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 100 }, (_, i) => NOW_YEAR - i);
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function ScrollPicker({ value, options, placeholder, suffix, disabled, onChange }: {
  value: number; options: { key: number; label: string }[]; placeholder: string;
  suffix?: string; disabled?: boolean; onChange: (v: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && listRef.current) {
      const sel = listRef.current.querySelector(".sp-option-selected");
      if (sel) sel.scrollIntoView({ block: "center" });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (listRef.current && !listRef.current.parentElement?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  return (
    <div className={`sp-wrapper${disabled ? " sp-disabled" : ""}`}>
      <div className="sp-btn" onClick={() => !disabled && setOpen(!open)}>
        <span>{value ? value + (suffix || "") : placeholder}</span>
        <svg className={`sp-arrow${open ? " sp-arrow-open" : ""}`} viewBox="0 0 10 6" width="10" height="6">
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {open && (
        <div className="sp-list" ref={listRef}>
          {options.map(o => (
            <div key={o.key} className={`sp-option${o.key === value ? " sp-option-selected" : ""}`}
              onClick={() => { onChange(o.key); setOpen(false); }}>
              {o.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BirthdayPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();
  const parts = value.split("-");
  const y = parts[0] ? parseInt(parts[0]) : 0;
  const m = parts[1] ? parseInt(parts[1]) : 0;
  const d = parts[2] ? parseInt(parts[2]) : 0;
  const days = y && m ? getDaysInMonth(y, m) : 31;

  function build(newY: number, newM: number, newD: number): string {
    if (!newY) return "";
    const mm = newM ? String(newM).padStart(2, "0") : "";
    const dd = newD ? String(newD).padStart(2, "0") : "";
    return `${newY}${mm ? "-" + mm : ""}${dd ? "-" + dd : ""}`;
  }

  return (
    <div className="birthday-picker">
      <ScrollPicker value={y} options={YEARS.map(v => ({ key: v, label: String(v) }))} placeholder={t("common.year")} suffix={t("common.year")} onChange={v => onChange(build(v, m, d))} />
      <ScrollPicker value={m} options={MONTHS.map(v => ({ key: v, label: v + t("common.month") }))} placeholder={t("common.month")} suffix={t("common.month")} disabled={!y} onChange={v => onChange(build(y, v, d))} />
      <ScrollPicker value={d} options={Array.from({ length: days }, (_, i) => i + 1).map(v => ({ key: v, label: v + t("common.day") }))} placeholder={t("common.day")} suffix={t("common.day")} disabled={!y || !m} onChange={v => onChange(build(y, m, v))} />
    </div>
  );
}

export default function Profile() {
  const { user: authUser, saveAuth, token } = useAuth();
  const { t } = useTranslation();
  const [user, setUser] = useState<User | null>(authUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingField, setEditingField] = useState<string | null>(null);
  const [fieldValue, setFieldValue] = useState("");

  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarImgError, setAvatarImgError] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasValidAvatar = user?.avatar_url?.startsWith("data:image/");

  const [emailStep, setEmailStep] = useState<"edit" | "verify">("edit");
  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [emailSuccess, setEmailSuccess] = useState("");

  useEffect(() => { getMe().then(setUser).catch(() => {}); }, []);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError("");
    setAvatarLoading(true);
    try {
      const updated = await uploadAvatar(file);
      if (token) saveAuth(token, updated);
      setUser(updated);
    } catch (err: any) {
      const msg = err.response?.data?.error || t("profile.avatarUploadFailed");
      setAvatarError(msg);
    } finally {
      setAvatarLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const GENDER_OPTIONS = [
    { db: "男", key: "common.genderMale" },
    { db: "女", key: "common.genderFemale" },
    { db: "未知", key: "common.genderUnknown" },
  ];

  function startEdit(field: string, value: string) {
    setEditingField(field);
    if (field === "gender") {
      const key = GENDER_KEY_MAP[value];
      setFieldValue(key || "common.genderMale");
    } else {
      setFieldValue(value || "");
    }
    setError("");
  }

  function cancelEdit() {
    setEditingField(null);
    setFieldValue("");
    setError("");
  }

  async function handleSave() {
    if (!editingField || !user) return;

    if (editingField === "username") {
      const val = fieldValue.trim();
      if (!val) { setError(t("profile.usernameEmpty")); return; }
      if (val === user.username) { cancelEdit(); return; }
    }

    if (editingField === "gender") {
      const orig = user.gender || "";
      const selected = GENDER_OPTIONS.find(o => o.key === fieldValue);
      const sendVal = selected?.db === "未知" ? "" : (selected?.db || "");
      if (sendVal === orig) { cancelEdit(); return; }
    }

    if (editingField === "birthday") {
      const val = fieldValue.trim();
      const orig = user.birthday || "";
      if (val && !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        setError(t("profile.incompleteDate"));
        return;
      }
      if (val === orig) { cancelEdit(); return; }
    }

    setError("");
    setLoading(true);
    try {
      let sendValue = fieldValue.trim();
      if (editingField === "gender") {
        const selected = GENDER_OPTIONS.find(o => o.key === fieldValue);
        sendValue = selected?.db === "未知" ? "" : (selected?.db || sendValue);
      }

      const updated = await updateMe({ [editingField]: sendValue });
      if (token) saveAuth(token, updated);
      setUser(updated);
      setEditingField(null);
      setFieldValue("");
    } catch (err: any) {
      const msg = err.response?.data?.error || t("profile.saveFailed");
      if (msg === "Username already exists") setError(t("profile.usernameTaken"));
      else if (msg.includes("birthday")) setError(t("profile.invalidDate"));
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendCode() {
    if (!newEmail.trim()) { setEmailError(t("profile.enterNewEmail")); return; }
    if (newEmail === user?.email) { setEmailError(t("profile.sameEmail")); return; }
    setEmailError(""); setEmailSuccess(""); setEmailLoading(true);
    try {
      await requestEmailChange(newEmail);
      setEmailStep("verify");
      setEmailSuccess(t("profile.codeSentSuccess"));
    } catch (err: any) {
      const msg = err.response?.data?.error || t("profile.sendFailed");
      setEmailError(msg === "Email already exists" ? t("profile.emailTaken") : msg === "This is already your current email" ? t("profile.sameEmail") : msg);
    } finally { setEmailLoading(false); }
  }

  async function handleConfirmCode() {
    if (!emailCode.trim() || emailCode.length !== 6) { setEmailError(t("profile.enterCode")); return; }
    setEmailError(""); setEmailSuccess(""); setEmailLoading(true);
    try {
      const updated = await confirmEmailChange(newEmail, emailCode);
      if (token) saveAuth(token, updated);
      setUser(updated);
      setEditingField(null); setEmailStep("edit"); setNewEmail(""); setEmailCode("");
    } catch (err: any) {
      const msg = err.response?.data?.error || t("profile.verifyFailed");
      setEmailError(msg === "Invalid or expired verification code" ? t("profile.invalidCode") : msg === "Email already exists" ? t("profile.emailTaken") : msg);
    } finally { setEmailLoading(false); }
  }

  if (!user) return null;
  const avatarLetter = user.username?.charAt(0).toUpperCase() || "?";

  return (
    <div className="container">
      <div className="profile-card">
        <div className="profile-header">
          <div className="profile-avatar-lg" onClick={() => { setAvatarImgError(false); fileInputRef.current?.click(); }}>
            {hasValidAvatar && !avatarImgError ? (
              <img src={user.avatar_url!} alt={t("userProfile.avatarAlt")} className="profile-avatar-img" onError={() => setAvatarImgError(true)} />
            ) : (
              avatarLetter
            )}
            <div className="profile-avatar-overlay">
              {avatarLoading ? t("profile.avatarUploading") : t("profile.changeAvatar")}
            </div>
          </div>
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" style={{ display: "none" }} onChange={handleAvatarChange} />
          {avatarError && <p className="profile-field-error" style={{ marginTop: 4 }}>{avatarError}</p>}
          <h2>{user.username}</h2>
          <p className="profile-uid">UID: {user.uid}</p>
          <p className="profile-bio-display">{user.bio || t("profile.mysteriousBio")}</p>
        </div>
        <div className="profile-fields">
          <SimpleField label={t("profile.username")} editing={editingField === "username"} displayValue={user.username}
            editInput={<input type="text" value={fieldValue} onChange={e => setFieldValue(e.target.value)} />}
            onStart={() => startEdit("username", user.username)} onSave={handleSave} onCancel={cancelEdit}
            loading={loading} error={editingField === "username" ? error : ""} t={t} />

          <SimpleField label={t("profile.bio")} editing={editingField === "bio"} displayValue={user.bio || ""} emptyText={t("profile.notFilled")}
            editInput={<textarea className="profile-bio-textarea" value={fieldValue} onChange={e => setFieldValue(e.target.value)} placeholder={t("profile.bioPlaceholder")} maxLength={200} rows={3} />}
            onStart={() => startEdit("bio", user.bio || "")} onSave={handleSave} onCancel={cancelEdit}
            loading={loading} error={editingField === "bio" ? error : ""} t={t} />

          <div className="profile-field">
            <div className="profile-field-label">{t("profile.email")}</div>
            <div className="profile-field-body">
              {editingField === "email" ? (
                <div className="profile-field-edit-col">
                  {emailStep === "edit" ? (
                    <div className="profile-field-edit">
                      <input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder={t("profile.newEmailPlaceholder")} />
                      <button className="profile-btn-save" onClick={handleSendCode} disabled={emailLoading}>{emailLoading ? "..." : t("profile.sendCode")}</button>
                      <button className="profile-btn-cancel" onClick={() => { setEditingField(null); setNewEmail(""); setEmailError(""); }}>{t("profile.cancel")}</button>
                    </div>
                  ) : (
                    <>
                      <div className="profile-email-verify-hint">{t("profile.codeSentTo")} <strong>{newEmail}</strong></div>
                      <div className="profile-field-edit">
                        <input type="text" value={emailCode} onChange={e => setEmailCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder={t("profile.codePlaceholder")} maxLength={6} />
                        <button className="profile-btn-save" onClick={handleConfirmCode} disabled={emailLoading}>{emailLoading ? "..." : t("logoutModal.confirm")}</button>
                        <button className="profile-btn-cancel" onClick={() => { setEmailStep("edit"); setEmailCode(""); setEmailError(""); }}>{t("profile.back")}</button>
                      </div>
                    </>
                  )}
                  {emailError && <p className="profile-field-error">{emailError}</p>}
                  {emailSuccess && <p className="profile-field-success">{emailSuccess}</p>}
                </div>
              ) : (
                <div className="profile-field-display">
                  <span>{user.email}</span>
                  {user.email_verified ? <span className="badge badge-verified">{t("profile.verified")}</span> : <span className="badge badge-unverified">{t("profile.unverified")}</span>}
                  <button className="profile-btn-edit" onClick={() => { setEditingField("email"); setEmailStep("edit"); setNewEmail(""); setEmailCode(""); setEmailError(""); }}>{t("profile.edit")}</button>
                </div>
              )}
            </div>
          </div>

          <SimpleField label={t("profile.gender")} editing={editingField === "gender"} displayValue={genderDisplay(user.gender, t) || t("profile.notFilled")} emptyText={t("profile.notFilled")}
            editInput={
              <select value={fieldValue} onChange={e => setFieldValue(e.target.value)}>
                {GENDER_OPTIONS.map(o => <option key={o.key} value={o.key}>{t(o.key)}</option>)}
              </select>
            }
            onStart={() => startEdit("gender", user.gender || "")} onSave={handleSave} onCancel={cancelEdit}
            loading={loading} error={editingField === "gender" ? error : ""} t={t} />

          <SimpleField label={t("profile.birthday")} editing={editingField === "birthday"} displayValue={birthdayDisplay(user.birthday, t) || t("profile.notFilled")} emptyText={t("profile.notFilled")}
            editInput={<BirthdayPicker value={fieldValue} onChange={setFieldValue} />}
            onStart={() => startEdit("birthday", user.birthday || "")} onSave={handleSave} onCancel={cancelEdit}
            loading={loading} error={editingField === "birthday" ? error : ""} t={t} />
        </div>
      </div>
    </div>
  );
}

function SimpleField({ label, editing, displayValue, emptyText, editInput, onStart, onSave, onCancel, loading, error, t }: {
  label: string; editing: boolean; displayValue: string; emptyText?: string;
  editInput: React.ReactNode; onStart: () => void; onSave: () => void; onCancel: () => void;
  loading: boolean; error?: string; t: (k: string) => string;
}) {
  return (
    <div className="profile-field">
      <div className="profile-field-label">{label}</div>
      <div className="profile-field-body">
        {editing ? (
          <div className="profile-field-edit-col">
            <div className="profile-field-edit">
              {editInput}
              <button className="profile-btn-save" onClick={onSave} disabled={loading}>{loading ? "..." : t("profile.save")}</button>
              <button className="profile-btn-cancel" onClick={onCancel}>{t("profile.cancel")}</button>
            </div>
            {error && <p className="profile-field-error">{error}</p>}
          </div>
        ) : (
          <div className="profile-field-display">
            <span className={!displayValue && emptyText ? "profile-value-empty" : ""}>{displayValue || emptyText || ""}</span>
            <button className="profile-btn-edit" onClick={onStart}>{t("profile.edit")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
