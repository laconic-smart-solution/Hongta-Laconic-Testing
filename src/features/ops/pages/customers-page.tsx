import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOps } from "@/shared/queries/ops.query";

export function CustomersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.customers ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.code} ${row.name} ${row.branch} ${row.phone}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("cust.crumb")} title={t("cust.title")} subtitle={t("cust.sub")} />
      <KpiGrid items={[{ key: "n", label: t("cust.count"), value: String(data.customers.length) }]} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">👥 {t("cust.book")}</Button>
        <Button type="button">+ {t("cust.add")}</Button>
        <Button type="button" variant="outline">📥 {t("qrlist.import")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("cust.search")} className="h-8 max-w-xs" />
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-max min-w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">รหัส</th>
              <th className="px-2.5 py-2">ชื่อลูกค้า</th>
              <th className="px-2.5 py-2">สาขา</th>
              <th className="px-2.5 py-2">กลุ่ม</th>
              <th className="px-2.5 py-2">ขั้นพิเศษ</th>
              <th className="px-2.5 py-2">ผู้ติดต่อ</th>
              <th className="px-2.5 py-2">เบอร์โทร</th>
              <th className="px-2.5 py-2">ที่อยู่</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 font-semibold">{row.code}</td>
                <td className="px-2.5 py-2">{row.name}</td>
                <td className="px-2.5 py-2">{row.branch}</td>
                <td className="px-2.5 py-2">{row.group}</td>
                <td className="px-2.5 py-2">{row.extra || "—"}</td>
                <td className="px-2.5 py-2">{row.contact}</td>
                <td className="px-2.5 py-2">{row.phone}</td>
                <td className="px-2.5 py-2">{row.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
