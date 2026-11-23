import { JobCheckField } from "@/features/jobs/components/job-check-field";

const TOGGLES = [
  { name: "optPo", label: "มี PO ลูกค้า · 含客户 PO" },
  { name: "optEditso", label: "✏ มีแก้ไข SO · 含修改 SO" },
  { name: "optStep", label: "มีงานติดตั้ง · 含安装工作" },
  { name: "optFix", label: "🛠 มีรอแก้ไขงาน · 含返工" },
  { name: "optCm", label: "มีใบส่งมอบ · 含送货单" },
  { name: "optCapex", label: "มีขั้นพิเศษ Capex / GR · 含 Capex/GR" },
  { name: "optIvwait", label: "🕓 มีขั้นรอเปิด IV · 含等待开发票" },
  { name: "optAi", label: "💰 มีเก็บเงินมัดจำ (AI) · 含预收订金" },
  { name: "optBilling", label: "มีการวางบิล (BI) · 含开账单" },
  { name: "optSr", label: "➖ มี SR (ลดหนี้) · 含减债" },
  { name: "optDr", label: "➕ มี DR (เพิ่มหนี้) · 含增债" },
] as const;

export function JobPathToggles() {
  return (
    <section className="rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">🛤️ เส้นทางงาน · 工作路径</div>
      <p className="mb-2 text-[11.5px] text-muted-foreground">ติ๊กเฉพาะขั้นตอนที่งานนี้ต้องผ่าน · 勾选本工作需经过的步骤</p>
      <div className="grid gap-1 sm:grid-cols-2">
        {TOGGLES.map((item) => (
          <JobCheckField key={item.name} name={item.name} className="mb-0 border-border bg-muted py-1.5 font-semibold">
            {item.label}
          </JobCheckField>
        ))}
      </div>
    </section>
  );
}
