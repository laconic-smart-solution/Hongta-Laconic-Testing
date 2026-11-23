import { useFormContext } from "react-hook-form";

import { JobCheckField } from "@/features/jobs/components/job-check-field";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";
import { useRrCatalog } from "@/shared/queries/rr.query";

export function JobRushInstaller() {
  const { watch, setValue } = useFormContext<JobFormValues>();
  const { data } = useRrCatalog();
  const rush = watch("rush");

  return (
    <>
      <section id="sec-rush" className="rounded-[12px] border border-warning/40 bg-warning/5 p-3">
        <div className="mb-2 text-[13px] font-extrabold">⚡ งานด่วน · 加急</div>
        <JobCheckField name="rush" className="border-warning/50 bg-warning/10 text-warning">
          ทำด่วน / เร่งงาน · 加急单
        </JobCheckField>
        {rush ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <JobTextField name="rushDate" label="📅 ส่งด่วนภายใน · 加急截止" type="date" />
            <JobTextField name="rushNote" label="หมายเหตุด่วน · 加急备注" />
          </div>
        ) : null}
      </section>

      <section id="sec-installer" className="rounded-[12px] border border-border bg-card p-3">
        <div className="mb-2 text-[13px] font-extrabold">🔧 ช่างติดตั้ง · 安装师傅</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="grid gap-1">
            <label htmlFor="installerName" className="text-[12px] font-medium">
              ชื่อช่าง · 师傅
            </label>
            <input
              id="installerName"
              list="job-installers"
              className="h-8 rounded-md border border-input bg-card px-2 text-[12.5px]"
              value={watch("installerName")}
              onChange={(event) => {
                const name = event.target.value;
                setValue("installerName", name);
                const hit = data?.installers.find((row) => row.name === name);
                if (hit) setValue("installerPhone", hit.phone);
              }}
            />
            <datalist id="job-installers">
              {(data?.installers ?? []).map((row) => (
                <option key={row.id} value={row.name} />
              ))}
            </datalist>
          </div>
          <JobTextField name="installerPhone" label="เบอร์ช่าง · 电话" />
        </div>
      </section>
    </>
  );
}
