import { useTranslation } from "react-i18next";

import type { Job } from "@/shared/services/job.service";
import { formatBaht } from "@/util/money";

const BAD_DEBT = "หนี้เสีย";

interface BadDebtCardProps {
  jobs: Job[];
  onOpen: () => void;
}

/** Testing renderBadDebtCard(): hidden when there is no bad debt in the current filter. */
export function BadDebtCard({ jobs, onOpen }: BadDebtCardProps) {
  const { t } = useTranslation("billing");
  const bad = jobs.filter((job) => job.closeStatus === BAD_DEBT);
  if (bad.length === 0) return null;
  const total = bad.reduce((sum, job) => sum + job.amount, 0);

  return (
    <div className="baddebt-card">
      <div className="bd-title mb-2 text-[14px] font-extrabold">
        {t("dashboard.bd_title")} ({bad.length}) — {t("dashboard.bd_total")} {formatBaht(total)}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(185px,1fr))] gap-2.5">
        <button type="button" className="bd-tile" onClick={onOpen}>
          <div className="bd-tile-title min-h-[30px] text-[11.5px] leading-[1.3] font-bold">{t("dashboard.bd_unclassified")}</div>
          <div className="text-[22px] font-extrabold text-foreground">
            {bad.length}
            <span className="text-[10px] text-muted-foreground"> {t("dashboard.bd_unit")}</span>
          </div>
          <div className="text-[12px] text-muted-foreground">{formatBaht(total)}</div>
        </button>
      </div>
    </div>
  );
}
