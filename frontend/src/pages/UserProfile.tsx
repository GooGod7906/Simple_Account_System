import { useState, useEffect } from "react";
import { useParams, Link } from "react-router";
import { useTranslation } from "react-i18next";
import { getPublicProfile } from "../api/user";
import type { UserProfilePublic } from "../types";

const GENDER_KEY_MAP: Record<string, string> = {
  "男": "common.genderMale",
  "女": "common.genderFemale",
  "未知": "common.genderUnknown",
};

function genderDisplay(g: string | null | undefined, t: (k: string) => string): string {
  if (!g || g === "未知") return t("profile.notFilled");
  const key = GENDER_KEY_MAP[g];
  return key ? t(key) : g;
}

function birthdayDisplay(b: string | null | undefined, t: (k: string, opts?: any) => string): string {
  if (!b) return t("profile.notFilled");
  const parts = b.split("-");
  if (parts.length === 3) {
    return t("common.birthdayFormat", { year: parseInt(parts[0]), month: parseInt(parts[1]), day: parseInt(parts[2]) });
  }
  return b;
}

export default function UserProfile() {
  const { uid, lang } = useParams<{ uid: string; lang: string }>();
  const { t } = useTranslation();
  const l = lang || "zh";
  const [profile, setProfile] = useState<UserProfilePublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [avatarImgError, setAvatarImgError] = useState(false);

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    setError("");
    setAvatarImgError(false);
    getPublicProfile(parseInt(uid, 10))
      .then(setProfile)
      .catch((err) => {
        const msg = err.response?.data?.error || t("userProfile.loadFailed");
        setError(msg === "User not found" ? t("userProfile.userNotFound") : msg);
      })
      .finally(() => setLoading(false));
  }, [uid, t]);

  if (loading) {
    return (
      <div className="container">
        <div className="userprofile-card">
          <div className="userprofile-loading">{t("userProfile.loading")}</div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container">
        <div className="userprofile-card">
          <div className="userprofile-error">
            <div className="userprofile-error-icon">!</div>
            <p>{error || t("userProfile.userNotFound")}</p>
            <Link to={`/${l}/`} className="btn btn-primary">{t("userProfile.backToHome")}</Link>
          </div>
        </div>
      </div>
    );
  }

  const avatarLetter = profile.username?.charAt(0).toUpperCase() || "?";
  const hasValidAvatar = profile.avatar_url?.startsWith("data:image/");

  return (
    <div className="container">
      <div className="userprofile-card">
        <div className="userprofile-header">
          <div className="userprofile-avatar">
            {hasValidAvatar && !avatarImgError ? (
              <img
                src={profile.avatar_url!}
                alt={t("userProfile.avatarAlt")}
                className="userprofile-avatar-img"
                onError={() => setAvatarImgError(true)}
              />
            ) : (
              avatarLetter
            )}
          </div>
          <div className="userprofile-username">{profile.username}</div>
          <div className="userprofile-uid">UID: {profile.uid}</div>
          <div className="userprofile-bio">
            {profile.bio || t("userProfile.mysteriousBio")}
          </div>
        </div>

        <div className="userprofile-fields">
          <div className="userprofile-field">
            <div className="userprofile-field-label">{t("userProfile.gender")}</div>
            <div className="userprofile-field-value">{genderDisplay(profile.gender, t)}</div>
          </div>
          <div className="userprofile-field">
            <div className="userprofile-field-label">{t("userProfile.birthday")}</div>
            <div className="userprofile-field-value">{birthdayDisplay(profile.birthday, t)}</div>
          </div>
          <div className="userprofile-field">
            <div className="userprofile-field-label">{t("userProfile.registeredAt")}</div>
            <div className="userprofile-field-value">{profile.created_at}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
