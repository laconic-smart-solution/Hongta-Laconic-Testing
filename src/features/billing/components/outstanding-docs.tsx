import { useTranslation } from "react-i18next";

import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import type { Job } from "@/shared/services/job.service";
import { formatBaht } from "@/util/money";

interface OutstandingDocsProps {
  title: string;
  jobs: Job[];
  onClose: () => void;
}

export function OutstandingDocs({ title, jobs, onClose }: OutstandingDocsProps) {
  const { t } = useTranslation("billing");

  return (
    <section className="mb-3.5 rounded-[12px] border border-info/40 bg-info/5 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-extrabold">📄 {title}</h3>
        <button type="button" className="text-[12px] text-muted-foreground" onClick={onClose}>
          {t("outstanding.close")}
        </button>
      </div>
      {jobs.length === 0 ? (
        <p className="text-[12.5px] text-muted-foreground">{t("outstanding.no_docs")}</p>
      ) : (
        <ul className="divide-y divide-border">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-[12.5px]">
              <JobDocLink jobId={job.id}>{job.soNo || job.qtNo}</JobDocLink>
              <span>{job.customerName}</span>
              <span className="text-muted-foreground">{job.currentStage}</span>
              <span className="font-semibold">{formatBaht(job.amount)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
