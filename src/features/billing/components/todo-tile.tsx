import { useTranslation } from "react-i18next";

import type { DashboardTile, TileTone } from "@/shared/services/dashboard.service";
import { cn } from "@/util/cn";
import { formatBaht } from "@/util/money";

const TONE_CLASS: Record<TileTone, string> = {
  info: "border-info text-info",
  success: "border-success text-success",
  warning: "border-warning text-warning",
  destructive: "border-destructive text-destructive",
  primary: "border-primary text-primary",
  accent: "border-accent text-accent",
};

interface TodoTileProps {
  tile: DashboardTile;
  isActive?: boolean;
  onSelect: (key: string) => void;
}

export function TodoTile({ tile, isActive = false, onSelect }: TodoTileProps) {
  const { t } = useTranslation("billing");
  const isEmpty = tile.count === 0 && !tile.isTotal;
  const unit = tile.unit ? t(`dash.unit_${tile.unit}`) : t("dash.unit_default");

  return (
    <button
      type="button"
      onClick={() => onSelect(tile.key)}
      className={cn(
        "relative flex min-h-[88px] flex-col rounded-[11px] border bg-card px-3 py-2.5 text-left",
        TONE_CLASS[tile.tone],
        tile.isTotal ? "border-2" : "border-[1.5px]",
        "border-l-[5px]",
        isEmpty && "opacity-50",
        isActive && "ring-2 ring-ring ring-offset-1",
      )}
    >
      <div className="text-[11.5px] leading-snug font-bold">
        {tile.emoji} {t(`dash.tile.${tile.key}`)}
      </div>
      <div className="mt-auto pt-1">
        <div className="text-[21px] leading-none font-extrabold text-foreground">
          {tile.count.toLocaleString()}
          <span className="text-[10px] font-semibold text-muted-foreground"> {unit}</span>
        </div>
        {tile.note ? (
          <div className="mt-0.5 text-[11px] text-muted-foreground">{tile.note}</div>
        ) : (
          <div className="mt-0.5 text-[11px] text-muted-foreground">{formatBaht(tile.amount)}</div>
        )}
      </div>
    </button>
  );
}
