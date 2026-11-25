import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/common/page-head";
import { useFilteredJobs, useUrgentJobs } from "@/shared/queries/job.query";
import { useUiStore } from "@/shared/stores/ui-store";
import { downloadCsv, jobsToCsvRows } from "@/util/csv";
import { formatBaht } from "@/util/money";

export function IssuesPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useFilteredJobs();
  const urgent = useUrgentJobs();
  const openJob = useUiStore((state) => state.openJob);
  const issues = [
    ...(data ?? []).filter((job) => job.issue),
    ...(urgent.data ?? []).filter((job) => !(data ?? []).some((row) => row.id === job.id)),
  ];

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("issues.crumb")} title={t("issues.title")} subtitle={t("issues.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => downloadCsv("hongta-issues.csv", jobsToCsvRows(issues))}>
          📤 {t("outstanding.export")}
        </Button>
      </div>
      {issues.length === 0 ? (
        <p className="text-[13px] text-muted-foreground">{t("dashboard.empty")}</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {issues.map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() => openJob(job.id)}
              className="rounded-[12px] border border-destructive/30 bg-card px-4 py-3 text-left"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-primary">{job.qtNo}</span>
                <span className="text-[12px] text-muted-foreground">{job.owner} · {job.dept}</span>
              </div>
              <div className="mt-1 text-[13px]">{job.customerName} — {job.description}</div>
              <div className="mt-1 text-[12.5px] font-semibold text-destructive">🚩 {job.issue}</div>
              <div className="mt-1 text-[12px] text-muted-foreground">{formatBaht(job.amount)}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
