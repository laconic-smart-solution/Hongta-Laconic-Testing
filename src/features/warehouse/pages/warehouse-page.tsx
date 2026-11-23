import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWarehouse } from "@/shared/queries/warehouse.query";
import { cn } from "@/util/cn";

export function WarehousePage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useWarehouse();
  const [tab, setTab] = useState<"balance" | "flow">("balance");
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const list = data?.items ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => `${item.sku} ${item.name}`.toLowerCase().includes(q));
  }, [data, query]);

  const moves = useMemo(() => {
    const list = data?.moves ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((item) => `${item.sku} ${item.name} ${item.so} ${item.reason}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("wh.crumb")} title={t("wh.title")} subtitle={t("wh.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">📥 {t("wh.in")}</Button>
        <Button type="button" variant="outline">📤 {t("wh.out")}</Button>
        <Button type="button" variant="outline">➕ {t("wh.add")}</Button>
        <Button type="button" variant="outline">📷 {t("wh.scan")}</Button>
        <Button type="button" variant="outline">📊 Export Excel</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("wh.search")} className="h-8 max-w-xs" />
      </div>
      <div className="mb-3 flex flex-wrap gap-2 border-b-2 border-border pb-2">
        <button
          type="button"
          onClick={() => setTab("balance")}
          className={cn("px-3 py-1.5 text-[13px] font-bold", tab === "balance" ? "border-b-2 border-primary text-primary" : "text-muted-foreground")}
        >
          💰 {t("wh.balance")}
        </button>
        <button
          type="button"
          onClick={() => setTab("flow")}
          className={cn("px-3 py-1.5 text-[13px] font-bold", tab === "flow" ? "border-b-2 border-primary text-primary" : "text-muted-foreground")}
        >
          📊 {t("wh.flow")}
        </button>
      </div>
      {tab === "balance" ? (
        <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-muted-foreground">
                <th className="px-2.5 py-2">SKU</th>
                <th className="px-2.5 py-2">สินค้า</th>
                <th className="px-2.5 py-2 text-right">คงเหลือ</th>
                <th className="px-2.5 py-2">หน่วย</th>
                <th className="px-2.5 py-2">ที่เก็บ</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-2.5 py-2 font-semibold">{item.sku}</td>
                  <td className="px-2.5 py-2">{item.name}</td>
                  <td className="px-2.5 py-2 text-right font-black">{item.qty}</td>
                  <td className="px-2.5 py-2">{item.unit}</td>
                  <td className="px-2.5 py-2">{item.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-muted-foreground">
                <th className="px-2.5 py-2">วันที่</th>
                <th className="px-2.5 py-2">ประเภท</th>
                <th className="px-2.5 py-2">SKU</th>
                <th className="px-2.5 py-2">สินค้า</th>
                <th className="px-2.5 py-2 text-right">จำนวน</th>
                <th className="px-2.5 py-2">เหตุผล</th>
                <th className="px-2.5 py-2">SO</th>
              </tr>
            </thead>
            <tbody>
              {moves.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-2.5 py-2">{item.date}</td>
                  <td className="px-2.5 py-2">{item.type === "in" ? "รับเข้า · 入库" : "เบิกออก · 出库"}</td>
                  <td className="px-2.5 py-2">{item.sku}</td>
                  <td className="px-2.5 py-2">{item.name}</td>
                  <td className="px-2.5 py-2 text-right">{item.qty}</td>
                  <td className="px-2.5 py-2">{item.reason}</td>
                  <td className="px-2.5 py-2">{item.so || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
