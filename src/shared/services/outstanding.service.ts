import { MOCK_JOBS } from "@/shared/services/job.service.mock";

export interface OutstandingBucket {
  so: number;
  iv: number;
  bi: number;
  other: number;
}

export interface OutstandingRow extends OutstandingBucket {
  key: string;
  label: string;
  sub?: string;
  count: number;
  total: number;
  jobIds: string[];
}

export interface OutstandingKpi {
  key: string;
  label: string;
  count: number;
  amount: number;
}

export interface OutstandingOverview {
  kpis: OutstandingKpi[];
  byYear: OutstandingRow[];
  byCustomer: OutstandingRow[];
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function emptyBucket(): OutstandingBucket {
  return { so: 0, iv: 0, bi: 0, other: 0 };
}

function addAmount(bucket: OutstandingBucket, stage: string, amount: number) {
  if (stage === "SO") bucket.so += amount;
  else if (stage === "IV") bucket.iv += amount;
  else if (stage === "BI") bucket.bi += amount;
  else bucket.other += amount;
}

function openJobs() {
  return MOCK_JOBS.filter((job) => !job.closeStatus);
}

function toRow(key: string, label: string, sub: string | undefined, jobs: typeof MOCK_JOBS): OutstandingRow {
  const bucket = emptyBucket();
  jobs.forEach((job) => addAmount(bucket, job.currentStage, job.amount));
  return {
    key,
    label,
    sub,
    count: jobs.length,
    jobIds: jobs.map((job) => job.id),
    ...bucket,
    total: bucket.so + bucket.iv + bucket.bi + bucket.other,
  };
}

export async function getOutstanding(): Promise<OutstandingOverview> {
  await delay();
  const open = openJobs();
  const years = [...new Set(open.map((job) => job.year))].sort((a, b) => b - a);
  const customers = [...new Set(open.map((job) => job.customerName))];

  const byYear = years.map((year) => toRow(String(year), String(year), undefined, open.filter((job) => job.year === year)));
  const byCustomer = customers
    .map((name) => {
      const jobs = open.filter((job) => job.customerName === name);
      return toRow(name, name, jobs[0]?.group, jobs);
    })
    .sort((a, b) => b.total - a.total);

  const totals = toRow("all", "all", undefined, open);
  return {
    kpis: [
      { key: "jobs", label: "งานค้าง · 未结", count: totals.count, amount: totals.total },
      { key: "so", label: "SO ค้าง · SO未付", count: open.filter((j) => j.currentStage === "SO").length, amount: totals.so },
      { key: "iv", label: "IV ค้าง · IV未付", count: open.filter((j) => j.currentStage === "IV").length, amount: totals.iv },
      { key: "bi", label: "BI ค้าง · BI未付", count: open.filter((j) => j.currentStage === "BI").length, amount: totals.bi },
    ],
    byYear,
    byCustomer,
  };
}
