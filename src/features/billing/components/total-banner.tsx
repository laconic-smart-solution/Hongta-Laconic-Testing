import { useTranslation } from "react-i18next";

import { formatBaht } from "@/util/money";

interface TotalBannerProps {
  openCount: number;
  openAmount: number;
  closedCount: number;
}

export function TotalBanner({ openCount, openAmount, closedCount }: TotalBannerProps) {
  const { t } = useTranslation("billing");

  return (
    <div className="mb-4 flex flex-wrap items-center gap-4 rounded-[14px] border-2 border-info bg-linear-to-br from-info/10 to-accent/10 px-5 py-3.5">
      <span className="text-[30px] leading-none">🏢</span>
      <div className="min-w-[180px] flex-1">
        <div className="text-[13.5px] font-extrabold text-info">{t("dashboard.sys_title")}</div>
        <div className="text-[11px] text-muted-foreground">{t("dashboard.sys_sub")}</div>
      </div>
      <div className="text-right">
        <div className="text-[32px] leading-none font-black text-foreground">
          {openCount.toLocaleString()}
          <span className="text-sm font-semibold text-muted-foreground"> {t("dashboard.sys_unit")}</span>
        </div>
        <div className="text-[13px] font-semibold text-muted-foreground">{formatBaht(openAmount)}</div>
      </div>
      <div className="border-l border-border pl-4 text-right">
        <div className="text-[11px] text-muted-foreground">{t("dashboard.sys_closed")}</div>
        <div className="text-lg font-bold text-muted-foreground">{closedCount.toLocaleString()}</div>
      </div>
    </div>
  );
}
