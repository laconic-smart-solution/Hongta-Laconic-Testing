import { useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import { calcVat } from "@/features/jobs/job-form-map";
import type { JobFormValues } from "@/features/jobs/job-form-schema";

export function JobPriceBreakdown() {
  const { watch, setValue } = useFormContext<JobFormValues>();
  const noVat = watch("noVat");
  const orderType = watch("orderType");
  const qtGross = watch("qtGross");
  const qtDiscount = watch("qtDiscount");
  const priceFinal = watch("priceFinal");
  const amount = watch("amount");
  const skipVat = noVat || orderType === "SN" || orderType === "SF" || orderType === "SS";

  return (
    <section id="price-breakdown-wrap" className="rounded-[12px] border border-border bg-muted p-3">
      <div className="mb-2 text-[13px] font-extrabold">🧾 แยกราคาบิล · 账单金额拆分</div>
      <div className="grid gap-2 sm:grid-cols-2">
        <JobTextField name="priceGross" label="ราคารวม · 总价" type="number" />
        <JobTextField name="priceDiscount" label="ส่วนลด · 减价" type="number" />
        <JobTextField name="priceVat" label="ภาษี 7% · 税7%" type="number" />
        <JobTextField name="priceFinal" label="ราคาสุทธิ · 最终价格" type="number" />
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            const money = calcVat(qtGross, qtDiscount, skipVat);
            setValue("priceGross", qtGross);
            setValue("priceDiscount", qtDiscount);
            setValue("priceVat", money.vat);
            setValue("priceFinal", money.amount);
          }}
        >
          ↧ ดึงราคารวมจาก QT · 从最新QT取价
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setValue("amount", Number(priceFinal) || 0)}>
          ↧ ใช้ราคาสุทธิเป็นยอดงาน · 用最终价作金额
        </Button>
      </div>
      {Math.abs((Number(priceFinal) || 0) - (Number(amount) || 0)) > 0.01 ? (
        <p className="mt-2 text-[12px] font-bold text-warning">ยอดงานกับราคาสุทธิไม่ตรง · 工单金额与最终价不一致</p>
      ) : null}
    </section>
  );
}
