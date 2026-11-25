import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateGroup, useOps } from "@/shared/queries/ops.query";
import { cn } from "@/util/cn";

export function GroupsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const create = useCreateGroup();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const rows = useMemo(() => {
    const list = data?.groups ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.code} ${row.name} ${row.desc}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("grp.crumb")} title={t("grp.title")} subtitle={t("grp.sub")} />
      <KpiGrid items={[{ key: "n", label: t("grp.count"), value: String(data.groups.length) }]} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("grp.add")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("grp.search")} className="h-8 max-w-xs" />
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void create
              .mutateAsync({ groupCode: code, groupName: name, description: desc })
              .then(() => {
                toast.success(tCommon("saved"));
                setCode("");
                setName("");
                setDesc("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder={t("grp.ph_code")} required />
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder={t("grp.ph_name")} required />
          <Input value={desc} onChange={(event) => setDesc(event.target.value)} placeholder={t("grp.ph_desc")} />
          <Button type="submit" size="sm" disabled={create.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("grp.col_color")}</th>
              <th className="px-2.5 py-2">{t("grp.col_code")}</th>
              <th className="px-2.5 py-2">{t("grp.col_name")}</th>
              <th className="px-2.5 py-2">{t("grp.col_desc")}</th>
              <th className="px-2.5 py-2 text-right">{t("grp.col_customers")}</th>
              <th className="px-2.5 py-2 text-right">{t("grp.col_jobs")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2">
                  <span className={cn("inline-block size-3 rounded-full", row.color)} />
                </td>
                <td className="px-2.5 py-2 font-semibold">{row.code}</td>
                <td className="px-2.5 py-2">{row.name}</td>
                <td className="px-2.5 py-2">{row.desc}</td>
                <td className="px-2.5 py-2 text-right">{row.customers}</td>
                <td className="px-2.5 py-2 text-right">{row.jobs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
