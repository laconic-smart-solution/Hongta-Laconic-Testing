import type { Job } from "@/shared/services/job.service";
import { formatBaht } from "@/util/money";

interface JobSummaryCardProps {
  job: Job;
}

export function JobSummaryCard({ job }: JobSummaryCardProps) {
  return (
    <div className="mb-3 grid grid-cols-2 gap-2 rounded-[12px] border border-border bg-muted px-3.5 py-3 sm:grid-cols-4">
      <div>
        <div className="text-[11px] text-muted-foreground">ลูกค้า · 客户</div>
        <div className="text-[13px] font-extrabold">{job.customerName}</div>
        <div className="text-[11px] text-muted-foreground">{job.branch} · {job.group}</div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">เอกสาร · 单据</div>
        <div className="text-[13px] font-extrabold text-info">{job.soNo || job.qtNo}</div>
        <div className="text-[11px] text-muted-foreground">{job.code}</div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">ขั้นปัจจุบัน · 当前阶段</div>
        <div className="text-[13px] font-extrabold">{job.currentStage}</div>
        <div className="text-[11px] text-muted-foreground">{job.dept} · {job.owner}</div>
      </div>
      <div>
        <div className="text-[11px] text-muted-foreground">ยอด · 金额</div>
        <div className="text-[13px] font-black">{formatBaht(job.amount)}</div>
        <div className="text-[11px] text-muted-foreground">{job.ageDays} วันค้าง · 天</div>
      </div>
    </div>
  );
}
