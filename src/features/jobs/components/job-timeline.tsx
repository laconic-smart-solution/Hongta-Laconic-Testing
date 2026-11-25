import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { STAGES, type StageKey } from "@/constants/stages";
import { useSetJobStage } from "@/shared/queries/job.query";
import { cn } from "@/util/cn";

interface JobTimelineProps {
  current: StageKey;
  jobId: string | null;
}

export function JobTimeline({ current, jobId }: JobTimelineProps) {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const setStage = useSetJobStage();
  const currentIndex = STAGES.findIndex((stage) => stage.key === current);

  return (
    <section className="mb-3 rounded-[12px] border border-border bg-card p-3">
      <div className="mb-2 text-[13px] font-extrabold">{t("job.timeline")}</div>
      <div className="flex flex-wrap items-center gap-1">
        {STAGES.map((stage, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "todo";
          return (
            <div key={stage.key} className="flex items-center gap-1">
              {index > 0 ? <span className="text-[11px] text-muted-foreground">→</span> : null}
              <button
                type="button"
                disabled={!jobId || setStage.isPending}
                data-state={state}
                className={cn(
                  "jd-stage rounded-full border px-2 py-0.5 text-[11px] font-bold",
                  "border-[color:var(--jd-stage)] text-[color:var(--jd-stage)]",
                )}
                onClick={() => {
                  if (!jobId) return;
                  void setStage.mutateAsync({ id: jobId, stage: stage.key }).catch(() => toast.error(tCommon("error")));
                }}
              >
                {stage.short}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
