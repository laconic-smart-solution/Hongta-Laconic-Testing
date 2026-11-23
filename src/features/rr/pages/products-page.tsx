import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRrCatalog } from "@/shared/queries/rr.query";
import { formatBaht } from "@/util/money";

export function ProductsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useRrCatalog();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.products ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.sku} ${row.name} ${row.category}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("products.crumb")} title={t("products.title")} subtitle={t("products.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">+ {t("products.add")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("products.search")} className="h-8 max-w-xs" />
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">รหัสสินค้า</th>
              <th className="px-2.5 py-2">ชื่อสินค้า</th>
              <th className="px-2.5 py-2">หมวด</th>
              <th className="px-2.5 py-2">ขั้นตอนการผลิต</th>
              <th className="px-2.5 py-2 text-right">ราคา/หน่วย</th>
              <th className="px-2.5 py-2">หน่วย</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 font-semibold">{row.sku}</td>
                <td className="px-2.5 py-2">{row.name}</td>
                <td className="px-2.5 py-2">{row.category}</td>
                <td className="px-2.5 py-2">{row.flow}</td>
                <td className="px-2.5 py-2 text-right">{formatBaht(row.price)}</td>
                <td className="px-2.5 py-2">{row.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
