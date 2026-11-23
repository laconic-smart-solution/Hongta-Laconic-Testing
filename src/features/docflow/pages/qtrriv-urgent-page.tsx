import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { UrgentBlock } from "@/features/docflow/components/urgent-block";
import { useDocflow } from "@/shared/queries/docflow.query";

export function QtrrivUrgentPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useDocflow();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead root="RR-QT-IV Flow · 单据流程" crumb={t("urgent.crumb")} title={t("urgent.title")} subtitle={t("urgent.sub")} />
      <KpiGrid items={data.kpis.slice(0, 4)} />
      <UrgentBlock title={t("urgent.wait_qt")} sub={t("urgent.wait_qt_sub")} jobs={data.jobs.filter((job) => job.status === "wait-qt" && job.daysO > 20)} />
      <UrgentBlock title={t("urgent.wait_iv")} sub={t("urgent.wait_iv_sub")} jobs={data.jobs.filter((job) => job.status === "wait-iv" && job.daysP > 20)} />
      <UrgentBlock title={t("urgent.nopo")} sub={t("urgent.nopo_sub")} jobs={data.jobs.filter((job) => !job.po)} />
      <UrgentBlock title={t("urgent.credit")} sub={t("urgent.credit_sub")} jobs={data.jobs.filter((job) => job.sr)} />
    </div>
  );
}
