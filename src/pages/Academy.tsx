import { useTranslation } from "react-i18next";
import DocSections from "../components/DocSections";

export default function Academy() {
  const { t } = useTranslation();
  const button = (
    <p>
      <a className="btn primary" href="https://academy.axondatabase.com" target="_blank" rel="noreferrer">{t("academy_button")} ↗</a>
    </p>
  );
  return (
    <DocSections prefix="academy" className="academy-page" actions={button} />
  );
}
