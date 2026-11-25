import { useTranslation } from "react-i18next";

import type { DocflowJob } from "@/shared/services/docflow.service";

interface UrgentBlockProps {
  title: string;
  sub: string;
  jobs: DocflowJob[];
}

export function UrgentBlock({ title, sub, jobs }: UrgentBlockProps) {
  const { t } = useTranslation("ops");

  return (
    <section className="mb-3 rounded-[12px] border border-border bg-card">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-[14px] font-extrabold">{title}</h3>
        <p className="text-[11px] text-muted-foreground">{sub}</p>
      </div>
      <div className="px-4 py-3">
        {jobs.length === 0 ? (
          <p className="text-[12px] text-muted-foreground">—</p>
        ) : (
          jobs.map((job) => (
            <div key={job.id} className="flex flex-wrap justify-between gap-2 border-b border-border py-2 text-[13px] last:border-0">
              <span className="font-bold text-info">{job.so}</span>
              <span>{job.brand}</span>
              <span>{t("days", { count: job.daysQ })}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
