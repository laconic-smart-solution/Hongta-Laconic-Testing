import { useFormContext } from "react-hook-form";

import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

const STAGES = [
  { value: "QT", label: "QT — ใบเสนอราคา" },
  { value: "PO", label: "PO — ใบสั่งซื้อลูกค้า" },
  { value: "SO", label: "SO/SN — ใบสั่งขาย" },
  { value: "STEP", label: "ติดตั้งงาน" },
  { value: "IV", label: "IV — ใบกำกับภาษี" },
  { value: "BI", label: "BI — ใบวางบิล" },
  { value: "PAID", label: "RE — รอรับชำระ" },
];

const CAUSES = [
  "รอ PO จากลูกค้า",
  "เอกสารไม่ครบ/ผิด",
  "ลูกค้าผัดผ่อนการจ่าย",
  "รอข้อมูลจากลูกค้า",
  "แก้งาน/ปัญหาคุณภาพ",
  "ปัญหาอื่นๆ",
];

export function JobIssueDetail() {
  const { register } = useFormContext<JobFormValues>();

  return (
    <section className="rounded-[12px] border border-destructive/40 bg-destructive/5 p-3">
      <div className="mb-2 text-[13px] font-extrabold text-destructive">🚩 เหตุการณ์พิเศษ / ติดปัญหา · 特殊事件/问题</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="grid gap-1">
          <label className="text-[12px]" htmlFor="issueStage">
            🎯 ติดปัญหาที่ขั้นไหน
          </label>
          <select id="issueStage" className={FILTER_SELECT_CLASS} {...register("issueStage")}>
            <option value="">- เลือกขั้น -</option>
            {STAGES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1">
          <label className="text-[12px]" htmlFor="issueCause">
            ⚡ สาเหตุปัญหา
          </label>
          <select id="issueCause" className={FILTER_SELECT_CLASS} {...register("issueCause")}>
            <option value="">- เลือกสาเหตุ -</option>
            {CAUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <JobTextField name="issue" label="📝 รายละเอียด · 详细说明" />
        <JobTextField name="issueOwner" label="🙋 ผู้รับผิดชอบการแก้ไข" />
        <JobTextField name="issueStart" label="📅 วันที่เริ่มติดปัญหา" type="date" />
        <JobTextField name="issueDue" label="⏰ วันที่คาดว่าจะแก้เสร็จ" type="date" />
        <JobTextField name="issueResult" label="✅ ผลการแก้ไข" className="sm:col-span-2" />
        <JobTextField name="notes" label="หมายเหตุงาน · 工作备注" className="sm:col-span-2" />
        <JobTextField name="closeStatus" label="สถานะปิดงาน · 结案状态" />
      </div>
    </section>
  );
}
