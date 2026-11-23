import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOps } from "@/shared/queries/ops.query";
import { cn } from "@/util/cn";

export function GroupsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("grp.crumb")} title={t("grp.title")} subtitle={t("grp.sub")} />
      <KpiGrid items={[{ key: "n", label: t("grp.count"), value: String(data.groups.length) }]} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">+ {t("grp.add")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input placeholder={t("grp.search")} className="h-8 max-w-xs" />
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">สี</th>
              <th className="px-2.5 py-2">รหัสกลุ่ม</th>
              <th className="px-2.5 py-2">ชื่อกลุ่ม</th>
              <th className="px-2.5 py-2">คำอธิบาย</th>
              <th className="px-2.5 py-2 text-right">ลูกค้า</th>
              <th className="px-2.5 py-2 text-right">งาน</th>
            </tr>
          </thead>
          <tbody>
            {data.groups.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2">
                  <span className={cn("inline-block size-3 rounded-full", row.color)} />
                </td>
                <td className="px-2.5 py-2 font-semibold">{row.code}</td>
                <td className="px-2.5 py-2">{row.name}</td>
                <td className="px-2.5 py-2">{row.desc}</td>
                <td className="px-2.5 py-2 text-right">{row.customers}</td>
                <td className="px-2.5 py-2 text-right">{row.jobs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
