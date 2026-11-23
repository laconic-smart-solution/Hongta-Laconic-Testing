import { cn } from "@/util/cn";

export interface KpiItem {
  key: string;
  label: string;
  value: string;
  hint?: string;
}

interface KpiGridProps {
  items: KpiItem[];
}

export function KpiGrid({ items }: KpiGridProps) {
  return (
    <div className="mb-3.5 grid grid-cols-2 gap-2.5 md:grid-cols-4">
      {items.map((item) => (
        <div key={item.key} className={cn("rounded-[12px] border border-border bg-card px-3.5 py-3")}>
          <div className="text-[11px] font-semibold text-muted-foreground">{item.label}</div>
          <div className="mt-1 text-[22px] leading-none font-black text-foreground">{item.value}</div>
          {item.hint ? <div className="mt-1 text-[11px] text-muted-foreground">{item.hint}</div> : null}
        </div>
      ))}
    </div>
  );
}
