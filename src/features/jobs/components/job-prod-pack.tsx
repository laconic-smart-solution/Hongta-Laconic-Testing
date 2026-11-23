import { useFormContext } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { JobCheckField } from "@/features/jobs/components/job-check-field";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

export function JobProdPack() {
  const { register, setValue, watch } = useFormContext<JobFormValues>();
  const qcPassed = watch("qcPassed");
  const hasPhoto = watch("hasPhoto");
  const deliveryDone = watch("deliveryDone");
  const invoiceDone = watch("invoiceDone");

  return (
    <div id="sec-prod" className="flex flex-col gap-2">
      <section className="rounded-[12px] border border-success/40 bg-success/5 p-3">
        <div className="mb-2 text-[13px] font-extrabold text-success">🏭 ส่งให้ฝ่ายผลิต · 放行给生产</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <JobTextField name="startDate" label="📅 วันที่รันงาน · 开单日期" type="date" />
          <JobTextField name="prodNote" label="📝 รายละเอียดการผลิต · 生产备注" />
        </div>
        <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => toast.message("ออกใบสั่งผลิต (จำลอง) · 生产单(模拟)")}>
          🏭 ออกใบสั่งผลิต · 生成生产单
        </Button>
      </section>

      <section id="qc-wrap" className="rounded-[12px] border border-warning/50 bg-warning/10 p-3">
        <div className="mb-2 text-[13px] font-extrabold">🔍 QC ตรวจก่อนออกจากโรงงาน · QC 出厂检验</div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={qcPassed ? "outline" : "default"}
            onClick={() => setValue("qcPassed", !qcPassed)}
          >
            {qcPassed ? "↩ ยกเลิก QC · 撤销" : "✅ QC ผ่าน · QC 通过"}
          </Button>
          <span className="text-[12px] font-semibold">{qcPassed ? "✅ ผ่านแล้ว · 已通过" : "⏳ รอ QC · 待检"}</span>
        </div>
      </section>

      <section className="rounded-[12px] border border-success/40 bg-success/5 p-3">
        <div className="mb-2 text-[13px] font-extrabold">🖼 รูปสำหรับใบสั่งผลิต · 生产单图片</div>
        <textarea
          rows={2}
          className="w-full rounded-md border border-input bg-card px-2 py-1.5 text-[12.5px]"
          placeholder="วางลิงก์รูปจาก Drive 1 บรรทัด/1 รูป"
          {...register("prodImages")}
        />
      </section>

      <section className="rounded-[12px] border border-info/40 bg-info/10 p-3">
        <JobCheckField name="hasPhoto" className="border-transparent bg-card text-foreground">
          📸 มีรูปประกอบงาน · 有工作照片
        </JobCheckField>
        <p className="mb-2 text-[12px] font-semibold">{hasPhoto ? "✅ มีรูปแล้ว" : "⚠ ยังไม่มีรูป · 暂无图片"}</p>
        <JobTextField name="photoUrl" label="🔗 URL รูป · 照片链接" />
      </section>

      <section className="rounded-[12px] border border-info/50 bg-info/10 p-3">
        <JobCheckField name="deliveryDone" className="border-transparent bg-card text-foreground">
          📦 มีใบส่งมอบงานแล้ว · 已有交付单
        </JobCheckField>
        <p className="mb-2 text-[12px] font-semibold">{deliveryDone ? "✅ ส่งมอบแล้ว" : "⚠ ยังไม่ส่งมอบ · 未交付"}</p>
        <JobTextField name="deliveryUrl" label="🔗 URL ใบส่งมอบ · 交付单链接" />
        <Button type="button" size="sm" className="mt-2" onClick={() => toast.message("สร้างใบส่งมอบ (จำลอง)")}>
          🧾 สร้างใบส่งมอบ · 生成交付单
        </Button>
      </section>

      <section className="rounded-[12px] border border-warning/50 bg-warning/10 p-3">
        <JobCheckField name="invoiceDone" className="border-transparent bg-card text-foreground">
          🧾 มีใบแจ้งหนี้/ใบส่งของแล้ว · 已有请款单
        </JobCheckField>
        <p className="mb-2 text-[12px] font-semibold">{invoiceDone ? "✅ มีใบแล้ว" : "⚠ ยังไม่มีใบแจ้งหนี้"}</p>
        <JobTextField name="invoiceUrl" label="🔗 URL ใบแจ้งหนี้ · 请款单链接" />
        <div className="mt-2">
          <JobTextField name="otherDocUrl" label="📎 เอกสารอื่นๆ · 其他文件" />
        </div>
      </section>
    </div>
  );
}
