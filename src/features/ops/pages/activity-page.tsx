import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOps } from "@/shared/queries/ops.query";

export function ActivityPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.activity ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.user} ${row.target} ${row.detail}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("act.crumb")} title={t("act.title")} subtitle={t("act.sub")} />
      <KpiGrid items={[{ key: "n", label: t("act.today"), value: String(data.activity.length) }]} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("act.search")} className="h-8 max-w-xs" />
        <Button type="button" variant="outline">📤 {t("export")}</Button>
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">{t("act.col_time")}</th>
              <th className="px-2.5 py-2">{t("act.col_user")}</th>
              <th className="px-2.5 py-2">{t("act.col_nick")}</th>
              <th className="px-2.5 py-2">{t("act.col_dept")}</th>
              <th className="px-2.5 py-2">{t("act.col_action")}</th>
              <th className="px-2.5 py-2">{t("act.col_target")}</th>
              <th className="px-2.5 py-2">{t("act.col_detail")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 whitespace-nowrap">{row.time}</td>
                <td className="px-2.5 py-2">{row.user}</td>
                <td className="px-2.5 py-2">{row.nick}</td>
                <td className="px-2.5 py-2">{row.dept}</td>
                <td className="px-2.5 py-2">{row.action}</td>
                <td className="px-2.5 py-2">{row.target}</td>
                <td className="px-2.5 py-2">{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
