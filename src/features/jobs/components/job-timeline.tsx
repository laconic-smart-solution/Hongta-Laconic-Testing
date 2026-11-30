import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { STAGES, type StageKey } from "@/constants/stages";
import { useSetJobStage } from "@/shared/queries/job.query";
import { cn } from "@/util/cn";

interface JobTimelineProps {
  current: StageKey;
  jobId: string | null;
}

/** Testing JOB_TIMELINE_STEPS node icons (client/app.js) for the stages Web tracks. */
const STAGE_ICON: Record<string, string> = {
  QT: "📝",
  PO: "🛍",
  SO: "📋",
  AI: "💰",
  STEP: "🔧",
  CM: "📄",
  CAPEX: "🛒",
  IV: "🧾",
  BI: "💳",
  PAID: "✅",
};

export function JobTimeline({ current, jobId }: JobTimelineProps) {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const setStage = useSetJobStage();
  const currentIndex = STAGES.findIndex((stage) => stage.key === current);

  return (
    <section className="jd-card">
      <div className="jd-card-h">
        <span className="jd-ic">🧭</span> {t("job.timeline")}
      </div>
      <div className="jd-timeline">
        {STAGES.map((stage, index) => {
          const state = index < currentIndex ? "done" : index === currentIndex ? "current" : "pending";
          return (
            <button
              key={stage.key}
              type="button"
              disabled={!jobId || setStage.isPending}
              className={cn("jd-tl-step", state)}
              onClick={() => {
                if (!jobId) return;
                void setStage.mutateAsync({ id: jobId, stage: stage.key }).catch(() => toast.error(tCommon("error")));
              }}
            >
              <div className="jd-tl-dot">{state === "done" ? "✓" : STAGE_ICON[stage.key] ?? "•"}</div>
              <div className="jd-tl-label">{stage.short}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
