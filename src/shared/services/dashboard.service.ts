import { listJobs, type Job } from "@/shared/services/job.service";

export type DeptTone = "mine" | "sales" | "purchasing" | "production" | "accounting" | "management";
export type TileTone = "info" | "success" | "warning" | "destructive" | "primary" | "accent";

export interface DashboardTile {
  key: string;
  emoji: string;
  title: string;
  count: number;
  amount: number;
  unit?: string;
  note?: string;
  tone: TileTone;
  isTotal?: boolean;
  jobIds: string[];
}

export interface DashboardRow {
  id: string;
  tone: DeptTone;
  icon: string;
  title: string;
  subtitle: string;
  tiles: DashboardTile[];
}

export interface DashboardOverview {
  openCount: number;
  openAmount: number;
  closedCount: number;
  rows: DashboardRow[];
}

function pick(jobs: Job[], match: (job: Job) => boolean): Job[] {
  return jobs.filter(match);
}

function tile(
  key: string,
  emoji: string,
  jobs: Job[],
  tone: TileTone,
  extra?: Partial<DashboardTile>,
): DashboardTile {
  return {
    key,
    emoji,
    title: key,
    count: jobs.length,
    amount: jobs.reduce((sum, job) => sum + job.amount, 0),
    tone,
    jobIds: jobs.map((job) => job.id),
    ...extra,
  };
}

export async function getDashboard(): Promise<DashboardOverview> {
  const jobs = await listJobs();
  const open = jobs.filter((job) => !job.closeStatus);
  const closed = jobs.filter((job) => Boolean(job.closeStatus));
  const stage = (key: Job["currentStage"]) => pick(open, (job) => job.currentStage === key);

  return {
    openCount: open.length,
    openAmount: open.reduce((sum, job) => sum + job.amount, 0),
    closedCount: closed.length,
    rows: [
      {
        id: "mine",
        tone: "mine",
        icon: "🗓️",
        title: "mine",
        subtitle: "mine_sub",
        tiles: [
          tile("meeting-today", "🏃", open.slice(0, 20), "accent", { unit: "pending_handoff" }),
          tile("approval-hub", "🖊️", pick(open, (job) => Boolean(job.issue) || job.currentStage === "QT"), "success"),
        ],
      },
      {
        id: "sales",
        tone: "sales",
        icon: "①",
        title: "sales",
        subtitle: "sales_sub",
        tiles: [
          tile("s-all", "📋", open, "info", { isTotal: true }),
          tile("s-inhand", "🗂️", stage("SO"), "info"),
          tile("s-atprod", "🏭", stage("STEP"), "info"),
          tile("s-install", "🔧", stage("CM"), "info"),
          tile("s-install-overdue", "⏰", pick(open, (job) => job.currentStage === "CM" && Boolean(job.installDate)), "destructive"),
          tile("s-wiring-todo", "🔌", pick(open, (job) => Boolean(job.wiring)), "success"),
          tile("s-billwait", "📤", stage("BI"), "success"),
          tile("s-rushjob", "⚡", pick(open, (job) => Boolean(job.rush)), "destructive"),
          tile("s-prodhandoff", "🏁", pick(open, (job) => job.currentStage === "STEP" || job.currentStage === "CM"), "success"),
          tile("s-soedit", "✏", pick(open, (job) => Boolean(job.optEditso)), "destructive"),
          tile("s-qt", "📝", stage("QT"), "accent"),
          tile("s-stock", "📦", pick(open, (job) => job.orderType === "Stock"), "warning"),
        ],
      },
      {
        id: "purchasing",
        tone: "purchasing",
        icon: "②",
        title: "purchasing",
        subtitle: "purchasing_sub",
        tiles: [
          tile("pu-toassign", "🔧", pick(open, (job) => job.installMode === "install" && !job.installerName), "warning"),
          tile("pu-datealert", "🔁", pick(open, (job) => Boolean(job.installDate)), "destructive"),
          tile("pu-fill", "🧾", stage("CM"), "accent"),
          tile("pu-assigned", "👷", pick(open, (job) => Boolean(job.installerName)), "success"),
          tile("pu-settle", "💰", pick(closed, (job) => job.installMode === "install"), "warning"),
          tile("pu-po", "🛒", stage("PO"), "accent"),
        ],
      },
      {
        id: "production",
        tone: "production",
        icon: "③",
        title: "production",
        subtitle: "production_sub",
        tiles: [
          tile("p-queue", "📥", stage("SO"), "success"),
          tile("p-making", "🏭", stage("STEP"), "success"),
          tile("p-qc", "🔍", pick(open, (job) => job.currentStage === "STEP" && !job.qcPassed), "warning"),
          tile("p-done", "🏁", stage("CM"), "info"),
          tile("p-wiring", "🔌", pick(open, (job) => Boolean(job.wiring)), "accent"),
        ],
      },
      {
        id: "accounting",
        tone: "accounting",
        icon: "④",
        title: "accounting",
        subtitle: "accounting_sub",
        tiles: [
          tile("a-ivwait", "⏳", pick(open, (job) => !job.ivNo && (job.currentStage === "IV" || job.currentStage === "CAPEX" || job.currentStage === "AI")), "accent"),
          tile("a-ivdone", "🧾", pick(open, (job) => Boolean(job.ivNo)), "info"),
          tile("a-bi", "📬", stage("BI"), "warning"),
          tile("a-paid", "💵", [...stage("PAID"), ...closed], "success"),
          tile("a-wht", "📑", pick(open, (job) => Boolean(job.ivNo) && !job.reNo), "destructive"),
          tile("a-park", "⏳", pick(open, (job) => job.currentStage === "BI"), "warning"),
        ],
      },
      {
        id: "management",
        tone: "management",
        icon: "👑",
        title: "management",
        subtitle: "management_sub",
        tiles: [
          tile("a-legal", "⚖️", pick(open, (job) => Boolean(job.issue)), "warning"),
          tile("a-fixlog", "🧠", [], "accent"),
        ],
      },
    ],
  };
}
