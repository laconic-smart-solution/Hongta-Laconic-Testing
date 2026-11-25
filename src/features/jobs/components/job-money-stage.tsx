import { useTranslation } from "react-i18next";

import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

interface JobMoneyStageProps {
  id: string;
  title: string;
  noName: keyof JobFormValues;
  dateName: keyof JobFormValues;
  amountName: keyof JobFormValues;
  paidName?: keyof JobFormValues;
}

export function JobMoneyStage({ id, title, noName, dateName, amountName, paidName }: JobMoneyStageProps) {
  const { t } = useTranslation("billing");

  return (
    <section id={id} className="rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">{title}</div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <JobTextField name={noName} label={t("job.form.doc_no")} />
        <JobTextField name={dateName} label={t("job.form.date")} type="date" />
        <JobTextField name={amountName} label={t("job.form.amount")} type="number" />
        {paidName ? <JobTextField name={paidName} label={t("job.form.paid_actual")} type="number" /> : null}
      </div>
    </section>
  );
}
