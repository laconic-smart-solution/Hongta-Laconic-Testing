import { useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

export function JobQtApprove() {
  const { t } = useTranslation("billing");
  const { watch, setValue } = useFormContext<JobFormValues>();
  const approved = watch("qtApproved");
  const at = watch("qtApprovedAt");

  return (
    <section id="sec-qt-approve" className="rounded-[12px] border border-success/30 bg-success/5 p-3">
      <div className="mb-2 text-[13px] font-extrabold">✅ อนุมัติ QT · 批准报价</div>
      {approved ? (
        <p className="mb-2 text-[12.5px] text-success">อนุมัติแล้ว · 已批准 {at}</p>
      ) : (
        <p className="mb-2 text-[12.5px] text-muted-foreground">ยังไม่อนุมัติ · 未批准</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          className="bg-success text-success-foreground hover:bg-success/90"
          onClick={() => {
            setValue("qtApproved", true);
            setValue("qtApprovedAt", new Date().toISOString().slice(0, 16).replace("T", " "));
            toast.success(t("job.approved"));
          }}
        >
          ✅ อนุมัติ QT · 批准
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setValue("qtApproved", false);
            setValue("qtApprovedAt", "");
          }}
        >
          ↺ ยกเลิกอนุมัติ · 撤销
        </Button>
      </div>
    </section>
  );
}