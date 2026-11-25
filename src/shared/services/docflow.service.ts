import { httpClient } from "@/app/api/http-client";
import { listJobs } from "@/shared/services/job.service";

export type DocflowStatus = "wait-install" | "wait-qt" | "wait-iv" | "done" | "credit";

export interface DocflowJob {
  id: string;
  jobId: string;
  yearWeek: string;
  so: string;
  qt: string;
  rr: string;
  brand: string;
  installDate: string;
  qtSign: string;
  iv: string;
  amount: number;
  discount: number;
  net: number;
  daysO: number;
  daysP: number;
  daysQ: number;
  po: string;
  sr: string;
  status: DocflowStatus;
}

export interface DocflowKpi {
  key: string;
  label: string;
  value: string;
}

export interface RankItem {
  label: string;
  value: string;
}

export interface DocflowOverview {
  kpis: DocflowKpi[];
  avgDays: Array<{ key: string; label: string; days: number }>;
  statuses: Array<{ key: DocflowStatus; label: string; count: number }>;
  brands: RankItem[];
  stuck: RankItem[];
  monthly: Array<{ month: string; count: number }>;
  jobs: DocflowJob[];
}

interface RrCountsDto {
  total: number;
  withInstall: number;
  withQuotation: number;
  withInvoice: number;
}

const STATUS_LABEL: Record<DocflowStatus, string> = {
  "wait-install": "wait_install",
  "wait-qt": "wait_qt",
  "wait-iv": "wait_iv",
  done: "done",
  credit: "credit",
};

function statusOf(job: { installDate?: string; qtNo: string; ivNo: string; closeStatus: string; creditNote?: string }): DocflowStatus {
  if (job.creditNote) return "credit";
  if (job.closeStatus) return "done";
  if (job.ivNo) return "wait-iv";
  if (!job.installDate) return "wait-install";
  return "wait-qt";
}

export async function getDocflow(): Promise<DocflowOverview> {
  const [jobs, rr] = await Promise.all([
    listJobs(),
    httpClient.get<RrCountsDto>("/api/v1/projects/rr-qt-iv").then((res) => res.data).catch(() => null),
  ]);
  const mapped: DocflowJob[] = jobs.map((job) => ({
    id: job.id,
    jobId: job.id,
    yearWeek: `${job.year}`,
    so: job.soNo,
    qt: job.qtNo,
    rr: "",
    brand: job.brand || job.group || job.customerName,
    installDate: job.installDate || "",
    qtSign: job.qtApprovedAt || "",
    iv: job.ivNo,
    amount: job.amount,
    discount: job.qtDiscount || 0,
    net: job.amount,
    daysO: job.ageDays,
    daysP: 0,
    daysQ: job.ageDays,
    po: job.poNo,
    sr: job.creditNote || "",
    status: statusOf(job),
  }));
  const statuses = (Object.keys(STATUS_LABEL) as DocflowStatus[]).map((key) => ({
    key,
    label: STATUS_LABEL[key],
    count: mapped.filter((job) => job.status === key).length,
  }));
  const brandMap = new Map<string, number>();
  mapped.forEach((job) => brandMap.set(job.brand, (brandMap.get(job.brand) ?? 0) + 1));
  const monthMap = new Map<string, number>();
  jobs.forEach((job) => {
    const month = (job.date || "").slice(0, 7);
    if (month) monthMap.set(month, (monthMap.get(month) ?? 0) + 1);
  });
  return {
    kpis: [
      { key: "all", label: "all", value: String(rr?.total ?? mapped.length) },
      { key: "wait-qt", label: "wait_qt", value: String(rr?.withQuotation ?? statuses.find((item) => item.key === "wait-qt")?.count ?? 0) },
      { key: "wait-iv", label: "wait_iv", value: String(rr?.withInvoice ?? statuses.find((item) => item.key === "wait-iv")?.count ?? 0) },
      { key: "overdue", label: "overdue", value: String(mapped.filter((job) => job.daysQ > 20).length) },
      { key: "nopo", label: "nopo", value: String(mapped.filter((job) => !job.po).length) },
      { key: "credit", label: "credit", value: String(mapped.filter((job) => job.sr).length) },
    ],
    avgDays: [
      { key: "o", label: "o", days: 0 },
      { key: "p", label: "p", days: 0 },
      { key: "q", label: "q", days: 0 },
      { key: "install", label: "install", days: 0 },
    ],
    statuses,
    brands: [...brandMap.entries()].slice(0, 8).map(([label, value]) => ({ label, value: String(value) })),
    stuck: mapped
      .slice()
      .sort((a, b) => b.daysQ - a.daysQ)
      .slice(0, 5)
      .map((job) => ({ label: `${job.so || job.qt} ${job.brand}`, value: String(job.daysQ) })),
    monthly: [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })),
    jobs: mapped,
  };
}
