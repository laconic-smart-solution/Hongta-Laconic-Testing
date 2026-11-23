import { useFormContext } from "react-hook-form";

import { JobCheckField } from "@/features/jobs/components/job-check-field";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

export function JobSoFlags() {
  const { watch } = useFormContext<JobFormValues>();
  const isSupplement = watch("isSupplement");
  const billOnly = watch("billOnly");

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-[12px] border border-warning/40 bg-warning/10 p-3">
        <JobCheckField name="isSupplement" className="mb-0 border-transparent bg-transparent p-0 text-warning">
          ➕ งานเพิ่ม · 增补项目（接在某张旧 SO 上）
        </JobCheckField>
        {isSupplement ? (
          <div className="mt-2">
            <JobTextField name="parentSo" label="🔗 เลขที่ SO เดิม · 旧 SO 号码" placeholder="เช่น SO6900123" />
            <JobCheckField name="billOnly" className="mt-2 border-transparent bg-transparent p-0 text-warning">
              💰 เก็บเงินอย่างเดียว — ไม่มีงานทำ · 只收钱·无实际工作
            </JobCheckField>
          </div>
        ) : null}
      </div>
      <div className="rounded-[12px] border border-warning/50 bg-warning/10 p-3">
        <JobCheckField name="noProd" className="mb-0 border-transparent bg-transparent p-0 text-warning">
          ⏭ งานนี้ไม่ต้องผ่านฝ่ายผลิต · 此单不用经过生产部
        </JobCheckField>
        {billOnly ? <p className="mt-1 text-[11.5px] text-warning">ใบนี้ไปสายบัญชีอย่างเดียว · 本单只走会计线</p> : null}
      </div>
    </div>
  );
}
