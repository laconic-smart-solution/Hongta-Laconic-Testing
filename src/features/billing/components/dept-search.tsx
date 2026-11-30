import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import type { DashboardRow } from "@/shared/services/dashboard.service";
import type { Job } from "@/shared/services/job.service";

interface DeptSearchProps {
  row: DashboardRow;
  jobs: Job[];
  onSelectTile: (key: string) => void;
}

/** Testing `_deptSearchBar`: search every card in one department row (min 2 chars, max 25 hits). */
export function DeptSearch({ row, jobs, onSelectTile }: DeptSearchProps) {
  const { t } = useTranslation("billing");
  const [query, setQuery] = useState("");

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return null;
    const byId = new Map(jobs.map((job) => [job.id, job]));
    const seen = new Map<string, { job: Job; tiles: { key: string; label: string }[] }>();
    row.tiles
      .filter((tile) => !tile.isTotal)
      .forEach((tile) => {
        tile.jobIds.forEach((id) => {
          const job = byId.get(id);
          if (!job) return;
          const hay = [job.code, job.qtNo, job.soNo, job.customerName, job.branch, job.owner, job.installerName]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return;
          const entry = seen.get(id) ?? { job, tiles: [] };
          if (!entry.tiles.some((item) => item.key === tile.key)) {
            entry.tiles.push({ key: tile.key, label: `${tile.emoji} ${t(`dash.tile.${tile.key}`)}` });
          }
          seen.set(id, entry);
        });
      });
    return [...seen.values()].slice(0, 25);
  }, [jobs, query, row.tiles, t]);

  return (
    <div className="col-span-full mb-1">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t("dashboard.dept_find_ph")}
        className="dept-find w-full max-w-[440px] rounded-lg bg-card px-2.5 py-[5px] text-[12px] outline-none"
      />
      {hits ? (
        <div className="mt-1 max-h-[300px] max-w-[660px] overflow-auto rounded-lg border border-border bg-card shadow-md">
          {hits.length === 0 ? (
            <div className="px-2.5 py-2 text-[12px] text-muted-foreground">{t("dashboard.dept_find_none")}</div>
          ) : (
            hits.map(({ job, tiles }) => (
              <div key={job.id} className="flex flex-wrap items-center gap-2 border-t border-border px-2.5 py-1.5 text-[12px] first:border-t-0">
                <JobDocLink jobId={job.id}>{job.soNo || job.qtNo || job.code}</JobDocLink>
                <span className="text-muted-foreground">{job.customerName.slice(0, 20)}</span>
                {tiles.map((tile) => (
                  <button
                    key={tile.key}
                    type="button"
                    className="rounded-md border border-border bg-background px-2 py-0.5 text-[10.5px] font-bold"
                    onClick={() => onSelectTile(tile.key)}
                  >
                    {tile.label}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
