import { useFormContext } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

const STAGES = [
  { value: "QT", key: "stage_qt" },
  { value: "PO", key: "stage_po" },
  { value: "SO", key: "stage_so" },
  { value: "STEP", key: "stage_step" },
  { value: "IV", key: "stage_iv" },
  { value: "BI", key: "stage_bi" },
  { value: "PAID", key: "stage_paid" },
] as const;

/** Stored values kept as legacy Thai strings for existing job data compatibility. */
const CAUSES = [
  { value: "รอ PO จากลูกค้า", key: "cause_wait_po" },
  { value: "เอกสารไม่ครบ/ผิด", key: "cause_docs" },
  { value: "ลูกค้าผัดผ่อนการจ่าย", key: "cause_payment" },
  { value: "รอข้อมูลจากลูกค้า", key: "cause_info" },
  { value: "แก้งาน/ปัญหาคุณภาพ", key: "cause_quality" },
  { value: "ปัญหาอื่นๆ", key: "cause_other" },
] as const;

export function JobIssueDetail() {
  const { t } = useTranslation("billing");
  const { register } = useFormContext<JobFormValues>();

  return (
    <section className="rounded-[12px] border border-destructive/40 bg-destructive/5 p-3">
      <div className="mb-2 text-[13px] font-extrabold text-destructive">🚩 {t("job.form.issue_title")}</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1">
          <label className="text-[12px]" htmlFor="issueStage">
            🎯 {t("job.form.issue_stage")}
          </label>
          <select id="issueStage" className={FILTER_SELECT_CLASS} {...register("issueStage")}>
            <option value="">{t("job.form.issue_stage_ph")}</option>
            {STAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {t(`job.form.${item.key}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <label className="text-[12px]" htmlFor="issueCause">
            ⚡ {t("job.form.issue_cause")}
          </label>
          <select id="issueCause" className={FILTER_SELECT_CLASS} {...register("issueCause")}>
            <option value="">{t("job.form.issue_cause_ph")}</option>
            {CAUSES.map((item) => (
              <option key={item.value} value={item.value}>
                {t(`job.form.${item.key}`)}
              </option>
            ))}
          </select>
        </div>
        <JobTextField name="issue" label={`📝 ${t("job.form.issue_detail")}`} />
        <JobTextField name="issueOwner" label={`🙋 ${t("job.form.issue_owner")}`} />
        <JobTextField name="issueStart" label={`📅 ${t("job.form.issue_start")}`} type="date" />
        <JobTextField name="issueDue" label={`⏰ ${t("job.form.issue_due")}`} type="date" />
        <JobTextField name="issueResult" label={`✅ ${t("job.form.issue_result")}`} className="sm:col-span-2" />
        <JobTextField name="notes" label={t("job.form.notes")} className="sm:col-span-2" />
        <JobTextField name="closeStatus" label={t("job.form.close_status")} />
      </div>
    </section>
  );
}
