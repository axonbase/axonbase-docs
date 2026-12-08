import { useTranslation } from "react-i18next";
import CodeTabs from "../../components/CodeTabs";
import RefTable from "../../components/RefTable";

export default function TimeTravel() {
  const { t } = useTranslation();
  const list = (key: string) => t(key, { returnObjects: true }) as string[];
  const rows = (key: string) => t(key, { returnObjects: true }) as string[][];
  const bullets = (key: string) => (
    <ul>{list(key).map((item) => <li key={item}>{item}</li>)}</ul>
  );
  return (
    <div className="page sql-time-travel-page">
      <h1>{t("sql_time_travel_title")}</h1>
      <p>{t("sql_time_travel_intro")}</p>

      <section>
        <h2>{t("sql_time_travel_enable_title")}</h2>
        <p>{t("sql_time_travel_enable_desc")}</p>
        <CodeTabs tabs={[{ label: "SQL", code: t("sql_time_travel_enable_code"), language: "sql" }]} />
        <p>{t("sql_time_travel_enable_note")}</p>
      </section>

      <section>
        <h2>{t("sql_time_travel_query_title")}</h2>
        <p>{t("sql_time_travel_query_desc")}</p>
        <CodeTabs tabs={[{ label: "SQL", code: t("sql_time_travel_query_code"), language: "sql" }]} />
        {bullets("sql_time_travel_query_rules")}
      </section>

      <section>
        <h2>{t("sql_time_travel_errors_title")}</h2>
        <RefTable headers={list("sql_time_travel_errors_headers")} rows={rows("sql_time_travel_errors_rows")} />
        <p>{t("sql_time_travel_errors_note")}</p>
      </section>

      <section>
        <h2>{t("sql_time_travel_how_title")}</h2>
        <p>{t("sql_time_travel_how_desc")}</p>
        {bullets("sql_time_travel_how_rules")}
      </section>

      <section>
        <h2>{t("sql_time_travel_retention_title")}</h2>
        <p>{t("sql_time_travel_retention_desc")}</p>
        <RefTable headers={list("sql_time_travel_retention_headers")} rows={rows("sql_time_travel_retention_rows")} />
      </section>

      <section>
        <h2>{t("sql_time_travel_cluster_title")}</h2>
        {bullets("sql_time_travel_cluster_rules")}
      </section>

      <section>
        <h2>{t("sql_time_travel_limits_title")}</h2>
        {bullets("sql_time_travel_limits_rules")}
      </section>

      <section>
        <h2>{t("sql_time_travel_diff_title")}</h2>
        <p>{t("sql_time_travel_diff_desc")}</p>
        <CodeTabs tabs={[{ label: "SQL", code: t("sql_time_travel_diff_sql"), language: "sql" }]} />
      </section>
    </div>
  );
}
