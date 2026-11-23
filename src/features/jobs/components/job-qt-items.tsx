import { useFieldArray, useFormContext } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobTextField } from "@/features/jobs/components/job-text-field";
import type { JobFormValues } from "@/features/jobs/job-form-schema";
import { formatBaht } from "@/util/money";

export function JobQtItems() {
  const { control, register, watch } = useFormContext<JobFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "qtItems" });
  const items = watch("qtItems");
  const total = (items ?? []).reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0);

  return (
    <section id="qt-items-wrap" className="rounded-[12px] border border-success/40 bg-success/5 p-3">
      <div className="mb-2 text-[13px] font-extrabold text-success">📋 รายการสินค้า/บริการ · 项目明细</div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            append({ id: `qi-${Date.now()}`, desc: "", size: "", qty: 1, unit: "", price: 0 })
          }
        >
          + เพิ่มแถว · 手动加一行
        </Button>
        <span className="text-[11.5px] text-muted-foreground">{fields.length} รายการ · 条</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-[12px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-1 py-1">รายการ · 项目</th>
              <th className="px-1 py-1">ขนาด · 尺寸</th>
              <th className="px-1 py-1 w-16">จำนวน</th>
              <th className="px-1 py-1 w-16">หน่วย</th>
              <th className="px-1 py-1 w-24">ราคา/หน่วย</th>
              <th className="px-1 py-1 w-24 text-right">รวม</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => {
              const qty = Number(items?.[index]?.qty) || 0;
              const price = Number(items?.[index]?.price) || 0;
              return (
                <tr key={field.id} className="border-t border-border/60">
                  <td className="px-1 py-1">
                    <Input className="h-8 text-[12px]" {...register(`qtItems.${index}.desc`)} />
                  </td>
                  <td className="px-1 py-1">
                    <Input className="h-8 text-[12px]" {...register(`qtItems.${index}.size`)} />
                  </td>
                  <td className="px-1 py-1">
                    <Input
                      type="number"
                      className="h-8 text-[12px]"
                      {...register(`qtItems.${index}.qty`, { setValueAs: (value) => Number(value) || 0 })}
                    />
                  </td>
                  <td className="px-1 py-1">
                    <Input className="h-8 text-[12px]" {...register(`qtItems.${index}.unit`)} />
                  </td>
                  <td className="px-1 py-1">
                    <Input
                      type="number"
                      className="h-8 text-[12px]"
                      {...register(`qtItems.${index}.price`, { setValueAs: (value) => Number(value) || 0 })}
                    />
                  </td>
                  <td className="px-1 py-1 text-right font-semibold">{formatBaht(qty * price)}</td>
                  <td className="px-1 py-1">
                    <button type="button" className="text-destructive" onClick={() => remove(index)}>
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-1 text-right text-[12px] font-extrabold">รวมรายการ · 明细合计 {formatBaht(total)}</div>
      <div className="mt-2 rounded-md border border-dashed border-warning bg-warning/10 p-2.5">
        <JobTextField name="creditNote" label="➖ รายการที่ต้องลดหนี้ · 需减债项目（无明细时）" />
        <div className="mt-2 max-w-[180px]">
          <JobTextField name="creditAmt" label="💵 ลดเท่าไร · 减多少" type="number" />
        </div>
      </div>
    </section>
  );
}
