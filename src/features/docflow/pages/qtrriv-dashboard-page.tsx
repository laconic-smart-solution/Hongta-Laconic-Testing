import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { useDocflow } from "@/shared/queries/docflow.query";

export function QtrrivDashboardPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useDocflow();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("qrd.crumb")} title={t("qrd.title")} subtitle={t("qrd.sub")} />
      <KpiGrid
        items={data.kpis.map((kpi) => ({
          ...kpi,
          label: t(`qrd.kpi_${kpi.key.replace(/-/g, "_")}`),
        }))}
      />
      <section className="mb-3.5 rounded-[12px] border border-border bg-card p-4">
        <h3 className="mb-3 text-[14px] font-extrabold">{t("qrd.avg")}</h3>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {data.avgDays.map((item) => (
            <div key={item.key} className="rounded-[10px] bg-muted px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{t(`qrd.avg_${item.key}`)}</div>
              <div className="text-[22px] font-black">{item.days}<span className="text-[12px] font-semibold"> {t("days_unit")}</span></div>
            </div>
          ))}
        </div>
      </section>
      <div className="mb-3.5 grid gap-3 md:grid-cols-3">
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h3 className="mb-2 text-[14px] font-extrabold">{t("qrd.status")}</h3>
          {data.statuses.map((item) => (
            <div key={item.key} className="mb-1.5 flex items-center justify-between text-[12.5px]">
              <span>{t(`qrd.status_${item.key.replace(/-/g, "_")}`)}</span>
              <b>{item.count}</b>
            </div>
          ))}
        </section>
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h3 className="mb-2 text-[14px] font-extrabold">{t("qrd.brand")}</h3>
          {data.brands.map((item) => (
            <div key={item.label} className="mb-1.5 flex justify-between text-[12.5px]">
              <span>{item.label}</span>
              <b>{item.value}</b>
            </div>
          ))}
        </section>
        <section className="rounded-[12px] border border-border bg-card p-4">
          <h3 className="mb-2 text-[14px] font-extrabold">{t("qrd.stuck")}</h3>
          {data.stuck.map((item) => (
            <div key={item.label} className="mb-1.5 flex justify-between text-[12.5px]">
              <span>{item.label}</span>
              <b className="text-destructive">{t("qrd.days", { count: item.value })}</b>
            </div>
          ))}
        </section>
      </div>
      <section className="rounded-[12px] border border-border bg-card p-4">
        <h3 className="mb-2 text-[14px] font-extrabold">{t("qrd.monthly")}</h3>
        <div className="flex flex-wrap gap-2">
          {data.monthly.map((item) => (
            <div key={item.month} className="rounded-[10px] border border-border px-3 py-2 text-[12.5px]">
              <div className="text-muted-foreground">{item.month}</div>
              <b className="text-[18px]">{item.count}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
