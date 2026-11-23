import { STAGES, type StageKey } from "@/constants/stages";
import { cn } from "@/util/cn";

interface JobTimelineProps {
  current: StageKey;
}

export function JobTimeline({ current }: JobTimelineProps) {
  const currentIndex = STAGES.findIndex((stage) => stage.key === current);

  return (
    <section className="mb-3 rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">
        <span className="mr-1">🧭</span> เส้นทาง & ความคืบหน้า <span className="text-muted-foreground">流程进度</span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {STAGES.map((stage, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "todo";
          return (
            <div key={stage.key} className="flex items-center gap-1">
              {index > 0 ? <span className="text-[11px] text-muted-foreground">→</span> : null}
              <span
                data-state={state}
                className={cn(
                  "jd-stage rounded-full border px-2 py-0.5 text-[11px] font-bold",
                  "border-[color:var(--jd-stage)] text-[color:var(--jd-stage)]",
                )}
              >
                {stage.short}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
