import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateCustomer, useOps } from "@/shared/queries/ops.query";

export function CustomersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const create = useCreateCustomer();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("");
  const [contact, setContact] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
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
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("cust.add")}</Button>
        <Button type="button" variant="outline">📥 {t("qrlist.import")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("cust.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void create
              .mutateAsync({
                customerCode: code,
                customerName: name,
                siteName: branch,
                contactPerson: contact,
                tel: phone,
                address,
              })
              .then(() => {
                toast.success(tCommon("saved"));
                setCode("");
                setName("");
                setBranch("");
                setContact("");
                setPhone("");
                setAddress("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder={t("cust.ph_code")} required />
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("cust.ph_name")} required />
          <Input value={branch} onChange={(event) => setBranch(event.target.value)} placeholder={t("cust.ph_branch")} />
          <Input value={contact} onChange={(event) => setContact(event.target.value)} placeholder={t("cust.ph_contact")} />
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t("cust.ph_phone")} />
          <Input value={address} onChange={(event) => setAddress(event.target.value)} placeholder={t("cust.ph_address")} />
          <Button type="submit" size="sm" disabled={create.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-max min-w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("cust.col_code")}</th>
              <th className="px-2.5 py-2">{t("cust.col_name")}</th>
              <th className="px-2.5 py-2">{t("cust.col_branch")}</th>
              <th className="px-2.5 py-2">{t("cust.col_group")}</th>
              <th className="px-2.5 py-2">{t("cust.col_extra")}</th>
              <th className="px-2.5 py-2">{t("cust.col_contact")}</th>
              <th className="px-2.5 py-2">{t("cust.col_phone")}</th>
              <th className="px-2.5 py-2">{t("cust.col_address")}</th>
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
