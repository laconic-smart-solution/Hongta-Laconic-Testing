import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { JobWideTable } from "@/features/billing/components/job-wide-table";
import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { useFilteredJobs } from "@/shared/queries/job.query";
import { usePipeline } from "@/shared/queries/pipeline.query";
import { cn } from "@/util/cn";
import { formatBaht } from "@/util/money";

export function BoardPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = usePipeline();
  const { data: jobs } = useFilteredJobs();
  const [stageKey, setStageKey] = useState<string>();

  const stage = data?.stages.find((item) => item.key === stageKey);
  const stageJobs = useMemo(() => {
    if (!stage || !jobs) return [];
    return jobs.filter((job) => stage.jobIds.includes(job.id));
  }, [jobs, stage]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  if (stage) {
    return (
      <div>
        <PageHead
          crumb={stage.short}
          title={`${stage.short} · ${t("board.detail")}`}
          subtitle={t("board.detail_sub")}
          action={
            <Button type="button" variant="outline" onClick={() => setStageKey(undefined)}>
              ← {t("board.back")}
            </Button>
          }
        />
        <JobWideTable jobs={stageJobs} emptyLabel={t("dashboard.empty")} />
      </div>
    );
  }

  return (
    <div>
      <PageHead crumb={t("board.crumb")} title={t("board.title")} subtitle={t("board.sub")} />
      <KpiGrid items={data.kpis.map((kpi) => ({ key: kpi.key, label: t(`board.kpi_${kpi.key}`), value: kpi.value }))} />
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {data.stages.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setStageKey(item.key)}
            className={cn(
              "rounded-[14px] border border-border bg-card px-3.5 py-3 text-left hover:-translate-y-0.5",
              item.count === 0 && "opacity-50",
            )}
          >
            <div className="text-[13px] font-extrabold">{item.short}</div>
            <div className="mt-2 text-[26px] leading-none font-black">{item.count}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{formatBaht(item.amount)}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
