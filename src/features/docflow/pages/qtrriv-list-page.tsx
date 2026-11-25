import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import { useDocflow } from "@/shared/queries/docflow.query";
import type { DocflowStatus } from "@/shared/services/docflow.service";
import { formatBaht } from "@/util/money";

export function QtrrivListPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useDocflow();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocflowStatus | "">("");

  const rows = useMemo(() => {
    let list = data?.jobs ?? [];
    if (status) list = list.filter((job) => job.status === status);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((job) => `${job.so} ${job.qt} ${job.rr} ${job.brand}`.toLowerCase().includes(q));
    return list;
  }, [data, query, status]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead root={t("flow_root")} crumb={t("qrlist.crumb")} title={t("qrlist.title")} subtitle={t("qrlist.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">+ {t("qrlist.add")}</Button>
        <Button type="button" variant="outline">📥 {t("qrlist.import")}</Button>
        <Button type="button" variant="outline">📤 {t("export")}</Button>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("qrlist.search")} className="h-8 max-w-xs" />
        <select className={FILTER_SELECT_CLASS} value={status} onChange={(event) => setStatus(event.target.value as DocflowStatus | "")}>
          <option value="">{t("qrlist.all_status")}</option>
          {data.statuses.map((item) => (
            <option key={item.key} value={item.key}>
              {t(`qrd.status_${item.key.replace(/-/g, "_")}`)}
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-max min-w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2 py-2">#</th>
              <th className="px-2 py-2">{t("qrlist.col_year_week")}</th>
              <th className="px-2 py-2">SO - QT</th>
              <th className="px-2 py-2">RR</th>
              <th className="px-2 py-2">Brand</th>
              <th className="px-2 py-2">{t("qrlist.col_install")}</th>
              <th className="px-2 py-2">QT Sign</th>
              <th className="px-2 py-2">IV</th>
              <th className="px-2 py-2 text-right">AMT</th>
              <th className="px-2 py-2 text-right">Net</th>
              <th className="px-2 py-2">O</th>
              <th className="px-2 py-2">P</th>
              <th className="px-2 py-2">Q</th>
              <th className="px-2 py-2">PO</th>
              <th className="px-2 py-2">SR</th>
              <th className="px-2 py-2">{t("qrlist.col_status")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2 py-2">{index + 1}</td>
                <td className="px-2 py-2 whitespace-nowrap">{row.yearWeek}</td>
                <td className="px-2 py-2 font-semibold text-info">
                  <JobDocLink jobId={row.jobId}>{row.so} / {row.qt}</JobDocLink>
                </td>
                <td className="px-2 py-2">{row.rr}</td>
                <td className="px-2 py-2">{row.brand}</td>
                <td className="px-2 py-2">{row.installDate || "—"}</td>
                <td className="px-2 py-2">{row.qtSign || "—"}</td>
                <td className="px-2 py-2">{row.iv || "—"}</td>
                <td className="px-2 py-2 text-right">{formatBaht(row.amount)}</td>
                <td className="px-2 py-2 text-right">{formatBaht(row.net)}</td>
                <td className="px-2 py-2">{row.daysO}</td>
                <td className="px-2 py-2">{row.daysP}</td>
                <td className="px-2 py-2 font-bold">{row.daysQ}</td>
                <td className="px-2 py-2">{row.po || "—"}</td>
                <td className="px-2 py-2">{row.sr || "—"}</td>
                <td className="px-2 py-2">{t(`qrd.status_${row.status.replace(/-/g, "_")}`)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground">{t("qrlist.footer", { count: rows.length })}</p>
    </div>
  );
}
