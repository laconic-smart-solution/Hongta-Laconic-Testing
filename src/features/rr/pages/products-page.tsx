import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateProduct, useRrCatalog } from "@/shared/queries/rr.query";
import { formatBaht } from "@/util/money";

export function ProductsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useRrCatalog();
  const create = useCreateProduct();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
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
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("products.add")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("products.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void create
              .mutateAsync({
                productCode: sku,
                productName: name,
                categoryName: category,
                unitName: unit,
                price: Number(price) || 0,
              })
              .then(() => {
                toast.success(tCommon("saved"));
                setSku("");
                setName("");
                setCategory("");
                setUnit("");
                setPrice("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={sku} onChange={(event) => setSku(event.target.value)} placeholder={t("rr.ph_sku")} />
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("rr.ph_product")} required />
          <Input value={category} onChange={(event) => setCategory(event.target.value)} placeholder={t("rr.ph_category")} />
          <Input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder={t("rr.ph_unit")} />
          <Input type="number" value={price} onChange={(event) => setPrice(event.target.value)} placeholder={t("rr.ph_price")} />
          <Button type="submit" size="sm" disabled={create.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("rr.col_sku")}</th>
              <th className="px-2.5 py-2">{t("rr.col_product")}</th>
              <th className="px-2.5 py-2">{t("rr.col_category")}</th>
              <th className="px-2.5 py-2">{t("rr.col_flow")}</th>
              <th className="px-2.5 py-2 text-right">{t("rr.col_price")}</th>
              <th className="px-2.5 py-2">{t("rr.col_unit")}</th>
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
