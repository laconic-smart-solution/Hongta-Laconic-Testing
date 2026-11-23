import { MOCK_DASHBOARD } from "@/shared/services/dashboard.service.mock";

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

function delay(ms = 280) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export async function getDashboard(): Promise<DashboardOverview> {
  await delay();
  return structuredClone(MOCK_DASHBOARD);
}
