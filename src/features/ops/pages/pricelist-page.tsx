import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAddPrice, useOps } from "@/shared/queries/ops.query";
import { formatBaht } from "@/util/money";

export function PricelistPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const add = useAddPrice();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [item, setItem] = useState("");
  const [size, setSize] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [unit, setUnit] = useState("");

  const rows = useMemo(() => {
    const list = data?.prices ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.item} ${row.size} ${row.brand}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <Link to="/assistant" className="mb-2.5 inline-flex rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-bold">
        ← {t("as.back")}
      </Link>
      <PageHead crumb={t("pl.crumb")} title={t("pl.title")} subtitle={t("pl.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("pl.add")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("pl.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-5"
          onSubmit={(event) => {
            event.preventDefault();
            void add.mutateAsync({ item, size, brand, price: Number(price) || 0, unit }).then(() => {
              toast.success(t("oi.saved"));
              setItem("");
              setSize("");
              setBrand("");
              setPrice("");
              setOpen(false);
            });
          }}
        >
          <Input value={item} onChange={(event) => setItem(event.target.value)} placeholder={t("pl.ph_item")} required />
          <Input value={size} onChange={(event) => setSize(event.target.value)} placeholder={t("pl.ph_size")} />
          <Input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder={t("pl.ph_brand")} />
          <Input value={price} onChange={(event) => setPrice(event.target.value)} placeholder={t("pl.ph_price")} type="number" />
          <Input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={t("pl.ph_unit")} />
          <Button type="submit" size="sm" className="sm:col-span-5" disabled={add.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      {rows.length === 0 ? (
        <div className="rounded-[10px] border border-border bg-card px-4 py-6 text-center text-[13px] text-muted-foreground">
          {t("pl.empty")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
          <table className="w-full text-[12.5px]">
            <thead>
              <tr className="text-left text-[11px] text-muted-foreground">
                <th className="px-2.5 py-2">{t("pl.col_item")}</th>
                <th className="px-2.5 py-2">{t("pl.col_size")}</th>
                <th className="px-2.5 py-2">{t("pl.col_brand")}</th>
                <th className="px-2.5 py-2">{t("pl.col_price")}</th>
                <th className="px-2.5 py-2">{t("pl.col_unit")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className="px-2.5 py-2 font-semibold">{row.item}</td>
                  <td className="px-2.5 py-2">{row.size}</td>
                  <td className="px-2.5 py-2">{row.brand}</td>
                  <td className="px-2.5 py-2">{formatBaht(row.price)}</td>
                  <td className="px-2.5 py-2">{row.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
