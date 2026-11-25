import { useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIdleWarehouseItems, useWarehouse, useWarehouseMutations } from "@/shared/queries/warehouse.query";
import { cn } from "@/util/cn";

export function WarehousePage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useWarehouse();
  const idle = useIdleWarehouseItems();
  const mutations = useWarehouseMutations();
  const [tab, setTab] = useState<"balance" | "flow" | "idle">("balance");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"none" | "add" | "in" | "out">("none");
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [location, setLocation] = useState("");
  const [itemId, setItemId] = useState("");
  const [qty, setQty] = useState("1");
  const [reason, setReason] = useState("");
  const [so, setSo] = useState("");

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

  async function onSubmitForm(event: FormEvent) {
    event.preventDefault();
    try {
      if (mode === "add") {
        await mutations.create.mutateAsync({ sku, name, unit, location });
      } else if (mode === "in") {
        await mutations.receive.mutateAsync({ itemId, qty: Number(qty) || 0, reason, so });
      } else if (mode === "out") {
        await mutations.issue.mutateAsync({ itemId, qty: Number(qty) || 0, reason, so });
      }
      toast.success(tCommon("saved"));
      setMode("none");
    } catch {
      toast.error(tCommon("error"));
    }
  }

  return (
    <div>
      <PageHead crumb={t("wh.crumb")} title={t("wh.title")} subtitle={t("wh.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setMode("in")}>📥 {t("wh.in")}</Button>
        <Button type="button" variant="outline" onClick={() => setMode("out")}>📤 {t("wh.out")}</Button>
        <Button type="button" variant="outline" onClick={() => setMode("add")}>➕ {t("wh.add")}</Button>
        <Button type="button" variant="outline" disabled>📷 {t("wh.scan")}</Button>
        <Button type="button" variant="outline">📊 {t("export")}</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (!itemId) {
              toast.message(t("wh.pick_first"));
              return;
            }
            void mutations.openJob
              .mutateAsync({ itemId, qty: Number(qty) || 1, eoNo: so })
              .then(() => toast.success(t("wh.job_opened")))
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          🧾 {t("wh.open_job")}
        </Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("wh.search")} className="h-8 max-w-xs" />
      </div>
      {mode !== "none" ? (
        <form className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-3" onSubmit={onSubmitForm}>
          {mode === "add" ? (
            <>
              <Input value={sku} onChange={(event) => setSku(event.target.value)} placeholder="SKU" required />
              <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("wh.ph_name")} required />
              <Input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={t("wh.ph_unit")} />
              <Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder={t("wh.ph_loc")} />
            </>
          ) : (
            <>
              <select className="h-9 rounded-md border border-input px-2 text-[12.5px]" value={itemId} onChange={(event) => setItemId(event.target.value)} required>
                <option value="">{t("wh.pick_item")}</option>
                {(data.items ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.sku} {item.name}
                  </option>
                ))}
              </select>
              <Input type="number" min="0.01" step="0.01" value={qty} onChange={(event) => setQty(event.target.value)} placeholder={t("wh.ph_qty")} required />
              <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t("wh.ph_reason")} />
              <Input value={so} onChange={(event) => setSo(event.target.value)} placeholder="SO" />
            </>
          )}
          <div className="flex gap-2 sm:col-span-3">
            <Button type="submit" size="sm">{tCommon("save")}</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setMode("none")}>{tCommon("cancel")}</Button>
          </div>
        </form>
      ) : null}
      <div className="mb-3 flex flex-wrap gap-2 border-b-2 border-border pb-2">
        {(["balance", "flow", "idle"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn("px-3 py-1.5 text-[13px] font-bold", tab === key ? "border-b-2 border-primary text-primary" : "text-muted-foreground")}
          >
            {key === "balance" ? `💰 ${t("wh.balance")}` : key === "flow" ? `📊 ${t("wh.flow")}` : `💤 ${t("wh.idle")}`}
          </button>
        ))}
      </div>
      {tab === "balance" ? (
        <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-muted-foreground">
                <th className="px-2.5 py-2">SKU</th>
                <th className="px-2.5 py-2">{t("wh.col_item")}</th>
                <th className="px-2.5 py-2 text-right">{t("wh.col_qty")}</th>
                <th className="px-2.5 py-2">{t("wh.col_unit")}</th>
                <th className="px-2.5 py-2">{t("wh.col_loc")}</th>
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
      ) : tab === "flow" ? (
        <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-muted-foreground">
                <th className="px-2.5 py-2">{t("wh.col_date")}</th>
                <th className="px-2.5 py-2">{t("wh.col_type")}</th>
                <th className="px-2.5 py-2">SKU</th>
                <th className="px-2.5 py-2">{t("wh.col_item")}</th>
                <th className="px-2.5 py-2 text-right">{t("wh.ph_qty")}</th>
                <th className="px-2.5 py-2">{t("wh.col_reason")}</th>
                <th className="px-2.5 py-2">SO</th>
                <th className="px-2.5 py-2" />
              </tr>
            </thead>
            <tbody>
              {moves.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-2.5 py-2">{item.date}</td>
                  <td className="px-2.5 py-2">{item.type === "in" ? t("wh.move_in") : t("wh.move_out")}</td>
                  <td className="px-2.5 py-2">{item.sku}</td>
                  <td className="px-2.5 py-2">{item.name}</td>
                  <td className="px-2.5 py-2 text-right">{item.qty}</td>
                  <td className="px-2.5 py-2">{item.reason}</td>
                  <td className="px-2.5 py-2">{item.so || "—"}</td>
                  <td className="px-2.5 py-2">
                    {item.type === "out" ? (
                      <div className="flex gap-1">
                        <Button type="button" size="sm" variant="outline" onClick={() => mutations.approve.mutateAsync(item.id).then(() => toast.success(t("wh.approved")), () => toast.error(tCommon("error")))}>
                          {t("wh.approve")}
                        </Button>
                        <Button type="button" size="sm" variant="outline" onClick={() => mutations.approve2.mutateAsync(item.id).then(() => toast.success(t("wh.approved2")), () => toast.error(tCommon("error")))}>
                          {t("wh.approve2")}
                        </Button>
                      </div>
                    ) : null}
                  </td>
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
                <th className="px-2.5 py-2">SKU</th>
                <th className="px-2.5 py-2">{t("wh.col_item")}</th>
                <th className="px-2.5 py-2 text-right">{t("wh.col_qty")}</th>
                <th className="px-2.5 py-2">{t("wh.col_loc")}</th>
              </tr>
            </thead>
            <tbody>
              {(idle.data ?? []).map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-2.5 py-2 font-semibold">{item.sku}</td>
                  <td className="px-2.5 py-2">{item.name}</td>
                  <td className="px-2.5 py-2 text-right">{item.qty}</td>
                  <td className="px-2.5 py-2">{item.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
