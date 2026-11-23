import { STAGES } from "@/constants/stages";
import { MOCK_JOBS } from "@/shared/services/job.service.mock";

export interface PipelineKpi {
  key: string;
  label: string;
  value: string;
}

export interface PipelineStage {
  key: string;
  short: string;
  count: number;
  amount: number;
  jobIds: string[];
}

export interface PipelineOverview {
  kpis: PipelineKpi[];
  stages: PipelineStage[];
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function getPipeline(): Promise<PipelineOverview> {
  await delay();
  const open = MOCK_JOBS.filter((job) => !job.closeStatus);
  const stages = STAGES.map((stage) => {
    const jobs = open.filter((job) => job.currentStage === stage.key);
    return {
      key: stage.key,
      short: stage.short,
      count: jobs.length,
      amount: jobs.reduce((sum, job) => sum + job.amount, 0),
      jobIds: jobs.map((job) => job.id),
    };
  });

  return {
    kpis: [
      { key: "open", label: "งานเปิด · 未结", value: String(open.length) },
      { key: "amount", label: "ยอดค้าง · 应付", value: `฿${open.reduce((sum, job) => sum + job.amount, 0).toLocaleString()}` },
      { key: "issue", label: "ติดปัญหา · 有问题", value: String(open.filter((job) => job.issue).length) },
      { key: "closed", label: "ปิดแล้ว · 已结", value: String(MOCK_JOBS.filter((job) => job.closeStatus).length) },
    ],
    stages,
  };
}
