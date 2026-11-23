import { TodoTile } from "@/features/billing/components/todo-tile";
import type { DashboardRow } from "@/shared/services/dashboard.service";

interface DeptRowProps {
  row: DashboardRow;
  activeKey?: string;
  onSelectTile: (key: string) => void;
}

export function DeptRow({ row, activeKey, onSelectTile }: DeptRowProps) {
  return (
    <div
      data-tone={row.tone}
      className="dept-row flex flex-nowrap items-start gap-3.5 rounded-[14px] border-[1.5px] border-[var(--dept-border)] bg-[var(--dept-row)] p-3"
    >
      <div className="flex w-[150px] shrink-0 items-center gap-2 rounded-xl border-[1.5px] border-[var(--dept-border)] bg-[var(--dept-label)] p-2.5">
        <span className="text-[22px] leading-none">{row.icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] leading-tight font-extrabold text-[var(--dept-title)]">{row.title}</span>
          <span className="text-[13px] text-[var(--dept-sub)]">{row.subtitle}</span>
        </span>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-[repeat(auto-fill,minmax(172px,1fr))] gap-3.5">
        {row.tiles.map((tile) => (
          <TodoTile key={tile.key} tile={tile} isActive={activeKey === tile.key} onSelect={onSelectTile} />
        ))}
      </div>
    </div>
  );
}
