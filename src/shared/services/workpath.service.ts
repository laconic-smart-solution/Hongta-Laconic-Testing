import { MOCK_JOBS } from "@/shared/services/job.service.mock";
import type { Job } from "@/shared/services/job.service";

export interface WorkpathStep {
  key: string;
  title: string;
  zh: string;
  count: number;
  amount: number;
  jobIds: string[];
}

export interface WorkpathDept {
  id: string;
  title: string;
}

export interface WorkpathOverview {
  depts: WorkpathDept[];
  steps: WorkpathStep[];
  jobs: Job[];
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const STEPS: Array<Omit<WorkpathStep, "count" | "amount" | "jobIds"> & { stages: Job["currentStage"][] }> = [
  { key: "qt", title: "ใบเสนอราคา", zh: "报价 QT", stages: ["QT"] },
  { key: "so", title: "เปิด SO", zh: "开SO", stages: ["SO", "PO"] },
  { key: "prod", title: "ผลิต/หน้างาน", zh: "生产", stages: ["STEP", "CM"] },
  { key: "iv", title: "ออก IV", zh: "开IV", stages: ["IV", "CAPEX", "AI"] },
  { key: "bi", title: "วางบิล BI", zh: "放单", stages: ["BI"] },
  { key: "re", title: "รับเงิน RE", zh: "收款", stages: ["PAID"] },
];

export async function getWorkpath(): Promise<WorkpathOverview> {
  await delay();
  const jobs = MOCK_JOBS.map((job) => ({ ...job }));
  const steps = STEPS.map((step) => {
    const matched = jobs.filter((job) => step.stages.includes(job.currentStage) && !job.closeStatus);
    return {
      key: step.key,
      title: step.title,
      zh: step.zh,
      count: matched.length,
      amount: matched.reduce((sum, job) => sum + job.amount, 0),
      jobIds: matched.map((job) => job.id),
    };
  });

  return {
    depts: [
      { id: "all", title: "ทั้งหมด · 全部" },
      { id: "sales", title: "ฝ่ายขาย · 业务" },
      { id: "production", title: "ฝ่ายผลิต · 生产" },
      { id: "accounting", title: "ฝ่ายบัญชี · 会计" },
    ],
    steps,
    jobs,
  };
}
