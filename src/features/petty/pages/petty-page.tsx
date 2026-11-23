import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { usePetty } from "@/shared/queries/petty.query";
import type { PettyStatus } from "@/shared/services/petty.service";
import { formatBaht } from "@/util/money";

const STATUS_LABEL: Record<PettyStatus, string> = {
  pending: "รออนุมัติ · 待批",
  approved: "อนุมัติแล้ว · 已批",
  paid: "โอนแล้ว · 已转",
  cleared: "เคลียร์แล้ว · 已核销",
};

export function PettyPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = usePetty();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  const kpis = (Object.keys(STATUS_LABEL) as PettyStatus[]).map((status) => ({
    key: status,
    label: STATUS_LABEL[status],
    value: String(data.requests.filter((item) => item.status === status).length),
  }));

  return (
    <div>
      <PageHead crumb={t("petty.crumb")} title={t("petty.title")} subtitle={t("petty.sub")} />
      <KpiGrid items={kpis} />
      <Button type="button" className="mb-3">+ {t("petty.add")}</Button>
      <div className="flex flex-col gap-2">
        {data.requests.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-4 py-3 text-[13px]">
            <span className="font-extrabold text-primary">{item.no}</span>
            <span>{item.title}</span>
            <span className="text-muted-foreground">{item.requester}</span>
            <span className="font-semibold">{formatBaht(item.amount)}</span>
            <span className="text-[11px]">{STATUS_LABEL[item.status]}</span>
            <span className="text-muted-foreground">{item.date}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
