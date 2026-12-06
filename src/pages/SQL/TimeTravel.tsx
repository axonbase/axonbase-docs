import { useTranslation } from "react-i18next";
import CodeTabs from "../../components/CodeTabs";

export default function TimeTravel() {
  const { t } = useTranslation();
  return (
    <div className="page sql-time-travel-page">
      <h1>{t("sql_time_travel_title")}</h1>
      <p className="release-warning" role="note">{t("sql_time_travel_intro")}</p>
      <section>
        <h2>{t("sql_time_travel_diff_title")}</h2>
        <p>{t("sql_time_travel_diff_desc")}</p>
        <CodeTabs tabs={[{ label: "SQL", code: t("sql_time_travel_diff_sql"), language: "sql" }]} />
      </section>
    </div>
  );
}
