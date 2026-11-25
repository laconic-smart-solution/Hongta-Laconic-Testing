import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import { useWorkflow } from "@/shared/queries/workflow.query";
import type { WorkflowKind, WorkflowStatus } from "@/shared/services/job.service";
import { cn } from "@/util/cn";
import { formatBaht } from "@/util/money";

export function WorkflowPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useWorkflow();
  const [kind, setKind] = useState<WorkflowKind>("gr");
  const [status, setStatus] = useState<WorkflowStatus>("active");
  const [query, setQuery] = useState("");

  const jobs = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.jobs.filter((job) => {
      if (job.workflowKind !== kind) return false;
      if (job.workflowStatus !== status) return false;
      if (!q) return true;
      return [job.customerName, job.qtNo, job.soNo].join(" ").toLowerCase().includes(q);
    });
  }, [data, kind, query, status]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("workflow.crumb")} title={t("workflow.title")} subtitle={t("workflow.sub")} />
      <KpiGrid
        items={data.kpis.map((kpi) => ({
          key: kpi.key,
          label: kpi.key === "active" ? t("workflow.kpi_active") : kpi.label,
          value: String(kpi.count),
        }))}
      />
      <div className="mb-2.5 flex flex-wrap gap-2">
        {(["gr", "capex", "mail"] as WorkflowKind[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setKind(item)}
            className={cn(
              "rounded-[10px] border px-3 py-2 text-[13px] font-bold",
              kind === item ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {item === "gr" ? "📦 GR" : item === "capex" ? "💰 Capex" : "📧 Mail"}{" "}
            <span className="text-[11px] opacity-80">{data.jobs.filter((job) => job.workflowKind === item).length}</span>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {(["active", "done"] as WorkflowStatus[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setStatus(item)}
            className={cn(
              "rounded-[10px] border px-3 py-1.5 text-[12.5px] font-semibold",
              status === item ? "border-info bg-info/10 text-info" : "border-border bg-card",
            )}
          >
            {item === "active" ? t("workflow.active") : t("workflow.done")}
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("workflow.search")} className="h-8 max-w-xs" />
        <Button type="button" variant="outline" size="sm">
          📤 {t("outstanding.export")}
        </Button>
      </div>
      {jobs.length === 0 ? (
        <div className="rounded-[12px] border border-border bg-card px-6 py-8 text-center">
          <div className="text-[48px]">📭</div>
          <div className="mt-2 text-[15px] font-bold">{t("workflow.empty_title")}</div>
          <div className="mx-auto mt-3 max-w-[520px] rounded-lg border border-warning bg-warning/10 px-4 py-3 text-left text-[12px] leading-relaxed">
            {t("workflow.empty_hint")}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {jobs.map((job) => (
            <div key={job.id} className="rounded-[12px] border border-border bg-card px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <JobDocLink jobId={job.id} className="text-primary">{job.soNo || job.qtNo}</JobDocLink>
                <span>{job.customerName}</span>
                <span className="font-semibold">{formatBaht(job.amount)}</span>
              </div>
              <div className="mt-1 text-[12px] text-muted-foreground">
                {job.group} · {job.owner} · {job.currentStage}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
