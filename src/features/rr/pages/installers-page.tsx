import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRrCatalog } from "@/shared/queries/rr.query";

export function InstallersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useRrCatalog();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.installers ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.name} ${row.phone} ${row.line}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("installers.crumb")} title={t("installers.title")} subtitle={t("installers.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">+ {t("installers.add")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("installers.search")} className="h-8 max-w-xs" />
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">ชื่อช่าง</th>
              <th className="px-2.5 py-2">เบอร์โทร</th>
              <th className="px-2.5 py-2">เลขบัตร</th>
              <th className="px-2.5 py-2">ทีม</th>
              <th className="px-2.5 py-2">โซน</th>
              <th className="px-2.5 py-2">เวลา</th>
              <th className="px-2.5 py-2">LINE</th>
              <th className="px-2.5 py-2">หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 font-semibold">{row.name}</td>
                <td className="px-2.5 py-2">{row.phone}</td>
                <td className="px-2.5 py-2">{row.idCard || "—"}</td>
                <td className="px-2.5 py-2">{row.team}</td>
                <td className="px-2.5 py-2">{row.zone}</td>
                <td className="px-2.5 py-2">{row.time}</td>
                <td className="px-2.5 py-2">{row.line}</td>
                <td className="px-2.5 py-2">{row.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
