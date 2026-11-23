import { useFormContext } from "react-hook-form";

import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

export function JobFileCenter() {
  const { watch } = useFormContext<JobFormValues>();
  const files = [
    { label: "แบบ/ดีไซน์ · 设计稿", url: watch("designUrl") },
    { label: "แผนที่ · 地图", url: watch("mapsUrl") },
    { label: "รูปหน้างาน · 现场照片", url: watch("photoUrl") },
    { label: "ใบส่งของ · 送货单", url: watch("deliveryUrl") },
    { label: "ใบกำกับ · 发票", url: watch("invoiceUrl") },
    { label: "เอกสารอื่น · 其他", url: watch("otherDocUrl") },
  ].filter((item) => item.url);

  return (
    <section id="sec-files" className="rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">📁 ศูนย์ไฟล์ · 文件中心</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <JobTextField name="otherDocUrl" label="ลิงก์เอกสารอื่น · 其他文件链接" />
      </div>
      <ul className="mt-2 space-y-1 text-[12.5px]">
        {files.length === 0 ? (
          <li className="text-muted-foreground">ยังไม่มีไฟล์ · 暂无文件</li>
        ) : (
          files.map((item) => (
            <li key={item.label} className="flex flex-wrap gap-2">
              <span className="text-muted-foreground">{item.label}</span>
              <a href={item.url} target="_blank" rel="noreferrer" className="text-primary underline">
                {item.url}
              </a>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}
