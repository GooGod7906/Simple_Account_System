import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";

export default function Home() {
  const { user } = useAuth();
  const { t } = useTranslation();

  return (
    <div className="container">
      <div className="home-welcome">
        <h1>{t("home.welcome", { username: user?.username })}</h1>
        <p>{t("home.subtitle")}</p>
      </div>
    </div>
  );
}
