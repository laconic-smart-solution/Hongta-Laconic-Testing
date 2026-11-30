import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { useIdleWarehouseItems, useWarehouse } from "@/shared/queries/warehouse.query";
import { cn } from "@/util/cn";
import { downloadCsv } from "@/util/csv";

const TEMPLATE_CSV = "sku,name,qty,unit,location\n";

export function WarehousePage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useWarehouse();
  const idle = useIdleWarehouseItems();
  const [tab, setTab] = useState<"balance" | "flow" | "trace" | "report">("balance");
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

  const unavailable = () => toast.info(t("write_unavailable"));

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hongta-warehouse-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <PageHead crumb={t("wh.crumb")} title={t("wh.title")} subtitle={t("wh.sub")} />
      <div className="sd-filter-bar">
        <button type="button" className="btn-primary" onClick={unavailable}>📥 {t("wh.in")}</button>
        <button type="button" className="btn-secondary" onClick={unavailable}>📤 {t("wh.out")}</button>
        <button type="button" className="btn-secondary" onClick={unavailable}>➕ {t("wh.add")}</button>
        <button type="button" className="btn-secondary" onClick={unavailable}>📋 {t("wh.count")}</button>
        <button type="button" className="btn-secondary" onClick={unavailable}>📷 {t("wh.scan")}</button>
        <button type="button" className="btn-secondary btn-wh-mts" onClick={unavailable}>🏭 {t("wh.mts")}</button>
        <button type="button" className="btn-secondary btn-wh-tmpl" onClick={downloadTemplate}><span className="wh-tmpl-icon">⬇️</span> {t("wh.template")}</button>
        <button type="button" className="btn-secondary btn-wh-import" onClick={unavailable}>⬆️ {t("wh.import")}</button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() =>
            tab === "flow"
              ? downloadCsv(
                  "hongta-warehouse-flow.csv",
                  moves.map((move) => ({ date: move.date, type: move.type, sku: move.sku, name: move.name, qty: move.qty, reason: move.reason, so: move.so })),
                )
              : downloadCsv(
                  "hongta-warehouse-balance.csv",
                  items.map((item) => ({ sku: item.sku, name: item.name, qty: item.qty, unit: item.unit, location: item.location })),
                )
          }
        >
          📊 {t("wh.export_excel")}
        </button>
        <button type="button" className="btn-secondary" onClick={unavailable}>🔄 {t("wh.migrate")}</button>
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("wh.search")} />
      </div>
      <div className="wh-subtabs">
        {([
          ["balance", `💰 ${t("wh.balance")}`],
          ["flow", `📊 ${t("wh.flow")}`],
          ["trace", `🔍 ${t("wh.trace")}`],
          ["report", `📈 ${t("wh.report")}`],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" className={cn("wh-subtab-btn", tab === key && "active")} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "balance" ? (
        items.length === 0 ? (
          <div className="wh-empty">{t("wh.empty")}</div>
        ) : (
          <div className="sd-table-wrap">
            <table className="sd-table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>{t("wh.col_item")}</th>
                  <th className="num">{t("wh.col_qty")}</th>
                  <th>{t("wh.col_unit")}</th>
                  <th>{t("wh.col_loc")}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-semibold">{item.sku}</td>
                    <td>{item.name}</td>
                    <td className="num font-black">{item.qty}</td>
                    <td>{item.unit}</td>
                    <td>{item.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === "flow" ? (
        moves.length === 0 ? (
          <div className="wh-empty">{t("wh.empty_flow")}</div>
        ) : (
          <div className="sd-table-wrap">
            <table className="sd-table">
              <thead>
                <tr>
                  <th>{t("wh.col_date")}</th>
                  <th>{t("wh.col_type")}</th>
                  <th>SKU</th>
                  <th>{t("wh.col_item")}</th>
                  <th className="num">{t("wh.ph_qty")}</th>
                  <th>{t("wh.col_reason")}</th>
                  <th>SO</th>
                </tr>
              </thead>
              <tbody>
                {moves.map((item) => (
                  <tr key={item.id}>
                    <td>{item.date}</td>
                    <td>{item.type === "in" ? t("wh.move_in") : t("wh.move_out")}</td>
                    <td>{item.sku}</td>
                    <td>{item.name}</td>
                    <td className="num">{item.qty}</td>
                    <td>{item.reason}</td>
                    <td>{item.so || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === "trace" ? (
        <div className="wh-empty">{query.trim() ? t("wh.empty_trace") : t("wh.trace_hint")}</div>
      ) : (idle.data ?? []).length === 0 ? (
        <div className="wh-empty">{t("wh.empty_report")}</div>
      ) : (
        <div className="sd-table-wrap">
          <table className="sd-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>{t("wh.col_item")}</th>
                <th className="num">{t("wh.col_qty")}</th>
                <th>{t("wh.col_loc")}</th>
              </tr>
            </thead>
            <tbody>
              {(idle.data ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="font-semibold">{item.sku}</td>
                  <td>{item.name}</td>
                  <td className="num">{item.qty}</td>
                  <td>{item.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
