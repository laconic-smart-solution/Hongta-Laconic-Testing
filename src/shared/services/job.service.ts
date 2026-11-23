import type { InstallMode, OrderType } from "@/constants/order-types";
import type { StageKey } from "@/constants/stages";
import { MOCK_JOBS } from "@/shared/services/job.service.mock";

export type CommissionState = "warn" | "overdue" | "ontrack" | "ok" | "late";
export type WorkflowKind = "gr" | "capex" | "mail";
export type WorkflowStatus = "active" | "done";

export interface QtItem {
  id: string;
  desc: string;
  size: string;
  qty: number;
  unit: string;
  price: number;
}

export interface Job {
  id: string;
  year: number;
  date: string;
  code: string;
  qtNo: string;
  soNo: string;
  poNo: string;
  ivNo: string;
  biNo: string;
  reNo: string;
  customerName: string;
  branch: string;
  group: string;
  description: string;
  currentStage: StageKey;
  amount: number;
  owner: string;
  dept: string;
  issue: string;
  closeStatus: string;
  closeDate: string;
  ageDays: number;
  commissionState: CommissionState;
  workflowKind?: WorkflowKind;
  workflowStatus?: WorkflowStatus;
  orderType?: OrderType;
  qtDate?: string;
  soDate?: string;
  customerCode?: string;
  brand?: string;
  noVat?: boolean;
  qtGross?: number;
  qtDiscount?: number;
  qtVat?: number;
  siteVisit?: boolean;
  siteVisitDate?: string;
  wiring?: boolean;
  installMode?: InstallMode;
  installDate?: string;
  installTod?: string;
  installTimeNote?: string;
  mapsUrl?: string;
  designUrl?: string;
  cmName?: string;
  cmPhone?: string;
  aiNo?: string;
  sfReason?: string;
  repairType?: string;
  repairBlame?: string;
  dmgSo?: string;
  dmgProduct?: string;
  dmgParty?: string;
  dmgDeduct?: number;
  dmgReason?: string;
  qtItems?: QtItem[];
  creditNote?: string;
  creditAmt?: number;
  isSupplement?: boolean;
  parentSo?: string;
  billOnly?: boolean;
  noProd?: boolean;
  priceGross?: number;
  priceDiscount?: number;
  priceVat?: number;
  priceFinal?: number;
  qcPassed?: boolean;
  prodNote?: string;
  prodImages?: string;
  startDate?: string;
  hasPhoto?: boolean;
  photoUrl?: string;
  deliveryDone?: boolean;
  deliveryUrl?: string;
  invoiceDone?: boolean;
  invoiceUrl?: string;
  otherDocUrl?: string;
  optPo?: boolean;
  optEditso?: boolean;
  optStep?: boolean;
  optFix?: boolean;
  optCm?: boolean;
  optCapex?: boolean;
  optIvwait?: boolean;
  optAi?: boolean;
  optBilling?: boolean;
  optSr?: boolean;
  optDr?: boolean;
  aiDate?: string;
  aiAmount?: number;
  aiPaid?: number;
  ivDate?: string;
  ivAmount?: number;
  biDate?: string;
  biAmount?: number;
  reDate?: string;
  reAmount?: number;
  rePaid?: number;
  notes?: string;
  issueStage?: string;
  issueCause?: string;
  issueOwner?: string;
  issueStart?: string;
  issueDue?: string;
  issueResult?: string;
  variations?: Array<{ id: string; desc: string; amount: number }>;
  rush?: boolean;
  rushDate?: string;
  rushNote?: string;
  installerName?: string;
  installerPhone?: string;
  qtApproved?: boolean;
  qtApprovedAt?: string;
}

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function listJobs(): Promise<Job[]> {
  await delay();
  return MOCK_JOBS.map((job) => ({ ...job }));
}

export async function getJob(id: string): Promise<Job | null> {
  await delay(120);
  const job = MOCK_JOBS.find((item) => item.id === id);
  return job ? { ...job } : null;
}

export function emptyJob(orderType: OrderType = "SO"): Job {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: "",
    year: new Date().getFullYear(),
    date: today,
    code: "",
    qtNo: "",
    soNo: "",
    poNo: "",
    ivNo: "",
    biNo: "",
    reNo: "",
    customerName: "",
    branch: "",
    group: "",
    description: "",
    currentStage: "QT",
    amount: 0,
    owner: "",
    dept: "ฝ่ายขาย",
    issue: "",
    closeStatus: "",
    closeDate: "",
    ageDays: 0,
    commissionState: "ontrack",
    orderType,
    qtDate: today,
    noVat: orderType === "SN" || orderType === "SF" || orderType === "SS" || orderType === "Stock",
    qtGross: 0,
    qtDiscount: 0,
    qtVat: 0,
  };
}

export async function saveJob(job: Job): Promise<Job> {
  await delay(180);
  if (!job.id) {
    const created: Job = {
      ...job,
      id: `job-${Date.now()}`,
      code: job.code || `HT-${String(MOCK_JOBS.length + 1).padStart(3, "0")}`,
      year: job.year || new Date().getFullYear(),
    };
    MOCK_JOBS.unshift(created);
    return { ...created };
  }
  const index = MOCK_JOBS.findIndex((item) => item.id === job.id);
  if (index === -1) {
    MOCK_JOBS.unshift({ ...job });
    return { ...job };
  }
  MOCK_JOBS[index] = { ...job };
  return { ...MOCK_JOBS[index] };
}

export async function deleteJob(id: string): Promise<boolean> {
  await delay(120);
  const index = MOCK_JOBS.findIndex((item) => item.id === id);
  if (index === -1) return false;
  MOCK_JOBS.splice(index, 1);
  return true;
}
