import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { DeptRow } from "@/features/billing/components/dept-row";
import { TotalBanner } from "@/features/billing/components/total-banner";
import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import { useDashboard } from "@/shared/queries/dashboard.query";
import { useFilteredJobs } from "@/shared/queries/job.query";
import { applyFilterToDashboard } from "@/util/filter-jobs";
import { formatBaht } from "@/util/money";

export function DashboardPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data: overview, isLoading, isError } = useDashboard();
  const { data: jobs } = useFilteredJobs();
  const navigate = useNavigate();
  const [activeKey, setActiveKey] = useState<string>();

  const filteredOverview = useMemo(() => {
    if (!overview) return undefined;
    return applyFilterToDashboard(overview, jobs ?? []);
  }, [jobs, overview]);

  const activeTile = useMemo(() => {
    if (!filteredOverview || !activeKey) return undefined;
    return filteredOverview.rows.flatMap((row) => row.tiles).find((tile) => tile.key === activeKey);
  }, [filteredOverview, activeKey]);

  const detailJobs = useMemo(() => {
    if (!activeTile || !jobs) return [];
    return jobs.filter((job) => activeTile.jobIds.includes(job.id));
  }, [activeTile, jobs]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  }

  if (isError || !overview || !filteredOverview) {
    return <p className="text-sm text-destructive">{tCommon("error")}</p>;
  }

  return (
    <div>
      <TotalBanner
        openCount={filteredOverview.openCount}
        openAmount={filteredOverview.openAmount}
        closedCount={filteredOverview.closedCount}
      />

      <div className="mb-1.5 flex flex-col gap-[18px]">
        {filteredOverview.rows.map((row) => (
          <DeptRow key={row.id} row={row} activeKey={activeKey} onSelectTile={setActiveKey} />
        ))}
      </div>

      {activeTile ? (
        <section className="mt-2.5 mb-8 rounded-[10px] border border-border bg-card p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-extrabold text-foreground">
              {activeTile.emoji} {t(`dash.tile.${activeTile.key}`)}
            </h2>
            <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setActiveKey(undefined)}>
              {t("dashboard.close_detail")}
            </button>
          </div>
          {detailJobs.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t("dashboard.empty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {detailJobs.map((job) => (
                <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]">
                  <JobDocLink jobId={job.id} className="text-primary">{job.qtNo}</JobDocLink>
                  <span>{job.customerName}</span>
                  <span className="text-muted-foreground">{job.owner}</span>
                  <span className="font-semibold">{formatBaht(job.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button type="button" className="rounded-[14px] border-[1.5px] border-info/40 bg-info/10 px-5 py-4 text-left" onClick={() => navigate("/billing/board")}>
          <div className="text-[17px] font-extrabold text-info">{t("dashboard.board_title")}</div>
          <div className="mt-1 text-xs text-info/80">{t("dashboard.board_sub")}</div>
        </button>
      </div>
    </div>
  );
}
