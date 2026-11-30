import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { BadDebtCard } from "@/features/billing/components/bad-debt-card";
import { DeptRow } from "@/features/billing/components/dept-row";
import { useDeptView } from "@/features/billing/lib/dept-view";
import { TotalBanner } from "@/features/billing/components/total-banner";
import { useDashboard } from "@/shared/queries/dashboard.query";
import { useFilteredJobs } from "@/shared/queries/job.query";

export function DashboardPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data: overview, isLoading, isError } = useDashboard();
  const { data: jobs } = useFilteredJobs();
  const navigate = useNavigate();
  const [activeKey, setActiveKey] = useState<string>();
  const { visibleDashRows, hideBoardPicker } = useDeptView();

  // Cards, counts and the system banner come straight from Testing's card engine (see dashboard.service).
  const filteredOverview = overview;

  const activeTile = useMemo(() => {
    if (!filteredOverview || !activeKey) return undefined;
    return filteredOverview.rows.flatMap((row) => row.tiles).find((tile) => tile.key === activeKey);
  }, [filteredOverview, activeKey]);

  const detailDocs = useMemo(() => {
    if (!activeTile || !overview) return [];
    return activeTile.jobIds.map((id) => overview.docs[id]).filter((doc) => doc !== undefined);
  }, [activeTile, overview]);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  }

  if (isError || !overview || !filteredOverview) {
    return <p className="text-sm text-destructive">{tCommon("error")}</p>;
  }

  return (
    <div>
      <BadDebtCard jobs={jobs ?? []} onOpen={() => navigate("/billing/board")} />

      {filteredOverview.canSeeAmount ? (
        <TotalBanner
          openCount={filteredOverview.openCount}
          openAmount={filteredOverview.openAmount}
          closedCount={filteredOverview.closedCount}
        />
      ) : null}

      <div className="mb-1.5 flex flex-col gap-[18px]">
        {filteredOverview.rows
          .filter((row) => {
            if (visibleDashRows && !visibleDashRows.includes(row.id)) return false;
            // Testing work-center stays in the DOM even when empty; hide the empty shell so
            // design / floor (which hide meeting+approval cards) show only their production panel.
            if (row.id === "mine" && row.tiles.length === 0) return false;
            return true;
          })
          .map((row) => (
          <DeptRow key={row.id} row={row} jobs={jobs ?? []} activeKey={activeKey} onSelectTile={setActiveKey} showAmount={filteredOverview.canSeeAmount} />
        ))}
      </div>

      {activeTile ? (
        <section className="mt-2.5 mb-[110px] rounded-[10px] border border-border bg-card p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-[13.5px] font-extrabold text-foreground">
              {activeTile.emoji} {t(`dash.tile.${activeTile.key}`)}
            </h2>
            <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setActiveKey(undefined)}>
              {t("dashboard.close_detail")}
            </button>
          </div>
          {detailDocs.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">{t("dashboard.empty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {detailDocs.map((doc) => (
                <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-[13px]">
                  <span className="font-semibold text-primary">{doc.soNo || doc.qtNo}</span>
                  <span>{doc.customer}</span>
                  <span className="text-muted-foreground">{doc.owner}</span>
                  {filteredOverview.canSeeAmount ? <span className="font-semibold">฿{doc.value.toLocaleString()}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {hideBoardPicker ? null : (
        <div className="mt-4 mb-1.5 grid grid-cols-[repeat(auto-fit,minmax(290px,1fr))] gap-4">
          <button type="button" className="board-card rounded-[14px] px-5 py-[18px] text-left" onClick={() => navigate("/billing/board")}>
            <div className="board-title text-[17px] font-extrabold">{t("dashboard.board_title")}</div>
            <div className="board-sub mt-1 text-xs">{t("dashboard.board_sub")}</div>
          </button>
        </div>
      )}
    </div>
  );
}
