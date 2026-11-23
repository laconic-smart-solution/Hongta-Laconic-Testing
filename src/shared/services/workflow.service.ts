import { MOCK_JOBS } from "@/shared/services/job.service.mock";
import type { Job, WorkflowKind, WorkflowStatus } from "@/shared/services/job.service";

export interface WorkflowKpi {
  key: string;
  label: string;
  count: number;
}

export interface WorkflowOverview {
  kpis: WorkflowKpi[];
  jobs: Job[];
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function getWorkflow(): Promise<WorkflowOverview> {
  await delay();
  const jobs = MOCK_JOBS.filter((job) => job.workflowKind).map((job) => ({ ...job }));
  const count = (kind: WorkflowKind, status?: WorkflowStatus) =>
    jobs.filter((job) => job.workflowKind === kind && (!status || job.workflowStatus === status)).length;

  return {
    kpis: [
      { key: "gr", label: "GR", count: count("gr") },
      { key: "capex", label: "Capex", count: count("capex") },
      { key: "mail", label: "Mail", count: 0 },
      { key: "active", label: "กำลังทำ · 进行中", count: jobs.filter((job) => job.workflowStatus === "active").length },
    ],
    jobs,
  };
}
