import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { OutstandingDocs } from "@/features/billing/components/outstanding-docs";
import { OutstandingTable } from "@/features/billing/components/outstanding-table";
import { useJobs } from "@/shared/queries/job.query";
import { downloadCsv, jobsToCsvRows } from "@/util/csv";
import { useOutstanding } from "@/shared/queries/outstanding.query";
import type { OutstandingRow } from "@/shared/services/outstanding.service";
import { formatBaht } from "@/util/money";

const SELECT_CLASS = "h-8 rounded-md border border-input bg-card px-2 text-[12px]";

export function OutstandingPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOutstanding();
  const { data: jobs } = useJobs();
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const [openRow, setOpenRow] = useState<OutstandingRow>();

  const byYear = useMemo(() => {
    if (!data) return [];
    if (!year) return data.byYear;
    return data.byYear.filter((row) => row.key === year);
  }, [data, year]);

  const byCustomer = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    let rows = data.byCustomer;
    if (year) {
      const yearIds = new Set(data.byYear.find((row) => row.key === year)?.jobIds ?? []);
      rows = rows
        .map((row) => ({ ...row, jobIds: row.jobIds.filter((id) => yearIds.has(id)), count: row.jobIds.filter((id) => yearIds.has(id)).length }))
        .filter((row) => row.jobIds.length > 0);
    }
    if (!q) return rows;
    return rows.filter((row) => `${row.label} ${row.sub ?? ""}`.toLowerCase().includes(q));
  }, [data, query, year]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("outstanding.crumb")} title={t("outstanding.title")} subtitle={t("outstanding.sub")} />
      <p className="mb-3 text-[12px] text-muted-foreground">{t("outstanding.hint")}</p>
      {openRow ? (
        <OutstandingDocs
          title={t("outstanding.docs_title", { label: openRow.label, count: openRow.count })}
          jobs={(jobs ?? []).filter((job) => openRow.jobIds.includes(job.id))}
          onClose={() => setOpenRow(undefined)}
        />
      ) : null}
      <KpiGrid
        items={data.kpis.map((kpi) => ({
          key: kpi.key,
          label: t(`outstanding.kpi_${kpi.key}`),
          value: String(kpi.count),
          hint: formatBaht(kpi.amount),
        }))}
      />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("outstanding.search")} className="h-8 max-w-xs" />
        <select className={SELECT_CLASS} value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">{t("chrome.year")}</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>
        <Button type="button" variant="outline" size="sm" onClick={() => { setQuery(""); setYear(""); }}>
          {t("outstanding.reset")}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => downloadCsv("hongta-outstanding.csv", jobsToCsvRows((jobs ?? []).filter((job) => !job.closeStatus && (!year || String(job.year) === year))))}
        >
          📤 {t("outstanding.export")}
        </Button>
      </div>
      <section className="mb-3.5 rounded-[12px] border border-border bg-card">
        <div className="flex items-baseline justify-between gap-2 border-b border-border px-4 py-3">
          <h3 className="text-[14px] font-extrabold">{t("outstanding.by_year")}</h3>
          <span className="text-[11px] text-muted-foreground">{t("outstanding.open_only")}</span>
        </div>
        <OutstandingTable rows={byYear} empty={t("dashboard.empty")} onOpenRow={setOpenRow} />
      </section>
      <section className="rounded-[12px] border border-border bg-card">
        <div className="flex items-baseline justify-between gap-2 border-b border-border px-4 py-3">
          <h3 className="text-[14px] font-extrabold">{t("outstanding.by_customer")}</h3>
          <span className="text-[11px] text-muted-foreground">{t("outstanding.sort_amount")}</span>
        </div>
        <OutstandingTable rows={byCustomer} empty={t("dashboard.empty")} onOpenRow={setOpenRow} />
      </section>
    </div>
  );
}
