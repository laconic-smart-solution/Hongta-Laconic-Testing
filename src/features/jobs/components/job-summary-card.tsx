import { useTranslation } from "react-i18next";

import type { Job } from "@/shared/services/job.service";
import { formatBaht } from "@/util/money";

interface JobSummaryCardProps {
  job: Job;
}

export function JobSummaryCard({ job }: JobSummaryCardProps) {
  const { t } = useTranslation("billing");

  return (
    <div className="mb-3 grid grid-cols-2 gap-2 rounded-[12px] border border-border bg-muted px-3.5 py-3 sm:grid-cols-4">
      <div>
        <div className="text-[11px] text-muted-foreground">{t("job.form.summary_customer")}</div>
        <div className="text-[13px] font-extrabold">{job.customerName}</div>
        <div className="text-[11px] text-muted-foreground">
          {job.branch} · {job.group}
        </div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">{t("job.form.summary_doc")}</div>
        <div className="text-[13px] font-extrabold text-info">{job.soNo || job.qtNo}</div>
        <div className="text-[11px] text-muted-foreground">{job.code}</div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">{t("job.form.summary_stage")}</div>
        <div className="text-[13px] font-extrabold">{job.currentStage}</div>
        <div className="text-[11px] text-muted-foreground">
          {job.dept} · {job.owner}
        </div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">{t("job.form.summary_amount")}</div>
        <div className="text-[13px] font-black">{formatBaht(job.amount)}</div>
        <div className="text-[11px] text-muted-foreground">{t("job.form.summary_age", { days: job.ageDays })}</div>
      </div>
    </div>
  );
}
