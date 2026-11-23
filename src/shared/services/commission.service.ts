import { MOCK_JOBS } from "@/shared/services/job.service.mock";
import type { CommissionState, Job } from "@/shared/services/job.service";

export interface CommissionChip {
  state: CommissionState;
  label: string;
  count: number;
}

export interface CommissionOverview {
  chips: CommissionChip[];
  jobs: Job[];
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

const CHIP_LABEL: Record<CommissionState, string> = {
  warn: "⚠ ใกล้ครบ 3 เดือน · 快超时",
  overdue: "❌ เกิน 3 เดือน · 已超时",
  ontrack: "🟢 ยังอยู่ในเวลา · 在期内",
  ok: "✅ ออก IV ทัน · 已达标",
  late: "⛔ ออก IV ช้า · IV超时",
};

export async function getCommission(): Promise<CommissionOverview> {
  await delay();
  const jobs = MOCK_JOBS.map((job) => ({ ...job }));
  const chips = (Object.keys(CHIP_LABEL) as CommissionState[]).map((state) => ({
    state,
    label: CHIP_LABEL[state],
    count: jobs.filter((job) => job.commissionState === state).length,
  }));
  return { chips, jobs };
}
