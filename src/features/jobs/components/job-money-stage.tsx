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
  return (
    <section id={id} className="rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">{title}</div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <JobTextField name={noName} label="เลขที่เอกสาร · 单号" />
        <JobTextField name={dateName} label="วันที่ · 日期" type="date" />
        <JobTextField name={amountName} label="ยอด · 金额" type="number" />
        {paidName ? <JobTextField name={paidName} label="รับจริง · 实收" type="number" /> : null}
      </div>
    </section>
  );
}
