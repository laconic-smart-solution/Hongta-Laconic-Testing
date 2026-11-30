import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateSubcontractor, useRrCatalog } from "@/shared/queries/rr.query";

export function SubcontractorsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useRrCatalog();
  const create = useCreateSubcontractor();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [type, setType] = useState("");
  const [note, setNote] = useState("");
  const rows = useMemo(() => {
    const list = data?.subcontractors ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.name} ${row.phone} ${row.type}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("subs.crumb")} title={t("subs.title")} subtitle={t("subs.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("subs.add")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("subs.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void create
              .mutateAsync({ subName: name, phone, sourceText: type, notes: note })
              .then(() => {
                toast.success(tCommon("saved"));
                setName("");
                setPhone("");
                setType("");
                setNote("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("rr.ph_name")} required />
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t("rr.ph_phone")} />
          <Input value={type} onChange={(event) => setType(event.target.value)} placeholder={t("rr.ph_type")} />
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder={t("rr.ph_note")} />
          <Button type="submit" size="sm" disabled={create.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="app-table">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th>#</th>
              <th>{t("rr.col_name")}</th>
              <th>{t("rr.col_phone")}</th>
              <th>{t("rr.col_type")}</th>
              <th>{t("rr.col_note")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-2.5 py-6 text-center text-muted-foreground">
                  {t("rr.empty")}
                </td>
              </tr>
            ) : null}
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td>{index + 1}</td>
                <td className="font-semibold">{row.name}</td>
                <td>{row.phone}</td>
                <td>{row.type}</td>
                <td>{row.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
