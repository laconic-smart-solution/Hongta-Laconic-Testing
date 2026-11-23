import { delay } from "@/util/delay";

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

const JOBS: DocflowJob[] = [
  {
    id: "d1",
    jobId: "job-1",
    yearWeek: "2026 / W12",
    so: "SO6901268",
    qt: "QT6901101",
    rr: "RR-088",
    brand: "Swensen's",
    installDate: "2026-03-02",
    qtSign: "2026-03-08",
    iv: "IV6900881",
    amount: 128500,
    discount: 0,
    net: 128500,
    daysO: 6,
    daysP: 4,
    daysQ: 10,
    po: "PO-8812",
    sr: "",
    status: "wait-iv",
  },
  {
    id: "d2",
    jobId: "job-2",
    yearWeek: "2026 / W09",
    so: "SO6901302",
    qt: "QT6901108",
    rr: "RR-102",
    brand: "Central",
    installDate: "2026-02-20",
    qtSign: "",
    iv: "",
    amount: 86400,
    discount: 2000,
    net: 84400,
    daysO: 28,
    daysP: 0,
    daysQ: 28,
    po: "",
    sr: "",
    status: "wait-qt",
  },
  {
    id: "d3",
    jobId: "job-4",
    yearWeek: "2026 / W07",
    so: "SO6901199",
    qt: "QT6901088",
    rr: "RR-077",
    brand: "TCC",
    installDate: "",
    qtSign: "",
    iv: "",
    amount: 41200,
    discount: 0,
    net: 41200,
    daysO: 0,
    daysP: 0,
    daysQ: 0,
    po: "PO-7701",
    sr: "",
    status: "wait-install",
  },
  {
    id: "d4",
    jobId: "job-6",
    yearWeek: "2025 / W48",
    so: "SO6901012",
    qt: "QT6900991",
    rr: "RR-044",
    brand: "Index",
    installDate: "2025-11-01",
    qtSign: "2025-11-04",
    iv: "IV6900511",
    amount: 156000,
    discount: 5000,
    net: 151000,
    daysO: 3,
    daysP: 5,
    daysQ: 8,
    po: "PO-5502",
    sr: "SR-12",
    status: "credit",
  },
];

const STATUS_LABEL: Record<DocflowStatus, string> = {
  "wait-install": "ยังไม่ติดตั้ง · 未安装",
  "wait-qt": "รอเจ้านายเซ็น QT · 等签QT",
  "wait-iv": "รอออก IV · 等开IV",
  done: "เสร็จสมบูรณ์ · 已完成",
  credit: "มี Credit Note · 有信用单",
};

export async function getDocflow(): Promise<DocflowOverview> {
  await delay();
  const jobs = structuredClone(JOBS);
  const statuses = (Object.keys(STATUS_LABEL) as DocflowStatus[]).map((key) => ({
    key,
    label: STATUS_LABEL[key],
    count: jobs.filter((job) => job.status === key).length,
  }));
  return {
    kpis: [
      { key: "all", label: "งานทั้งหมด · 全部", value: String(jobs.length) },
      { key: "wait-qt", label: "รอเซ็น QT", value: String(jobs.filter((j) => j.status === "wait-qt").length) },
      { key: "wait-iv", label: "รอออก IV", value: String(jobs.filter((j) => j.status === "wait-iv").length) },
      { key: "overdue", label: "ล่าช้า >20 วัน", value: String(jobs.filter((j) => j.daysQ > 20).length) },
      { key: "nopo", label: "ยังไม่มี PO", value: String(jobs.filter((j) => !j.po).length) },
      { key: "credit", label: "Credit Note", value: String(jobs.filter((j) => j.sr).length) },
    ],
    avgDays: [
      { key: "o", label: "ติดตั้ง → เซ็น QT", days: 12 },
      { key: "p", label: "เซ็น QT → IV", days: 5 },
      { key: "q", label: "รวมทั้งเส้น", days: 17 },
      { key: "install", label: "รอดติดตั้ง", days: 8 },
    ],
    statuses,
    brands: [
      { label: "Swensen's", value: "1" },
      { label: "Central", value: "1" },
      { label: "TCC", value: "1" },
      { label: "Index", value: "1" },
    ],
    stuck: jobs
      .slice()
      .sort((a, b) => b.daysQ - a.daysQ)
      .slice(0, 5)
      .map((job) => ({ label: `${job.so} ${job.brand}`, value: `${job.daysQ} วัน` })),
    monthly: [
      { month: "2026-01", count: 1 },
      { month: "2026-02", count: 1 },
      { month: "2026-03", count: 2 },
    ],
    jobs,
  };
}
