import { delay } from "@/util/delay";

export type PettyStatus = "pending" | "approved" | "paid" | "cleared";

export interface PettyRequest {
  id: string;
  no: string;
  title: string;
  requester: string;
  amount: number;
  status: PettyStatus;
  date: string;
}

export interface PettyOverview {
  requests: PettyRequest[];
}

const MOCK: PettyRequest[] = [
  { id: "pc1", no: "PC-026", title: "ค่าแท็กซี่ดูหน้างาน", requester: "Nack", amount: 850, status: "pending", date: "2026-03-20" },
  { id: "pc2", no: "PC-025", title: "ซื้อเทป/กาว", requester: "Oh", amount: 1200, status: "approved", date: "2026-03-18" },
  { id: "pc3", no: "PC-024", title: "ค่าน้ำมันรถกระบะ", requester: "Gee", amount: 2400, status: "paid", date: "2026-03-12" },
  { id: "pc4", no: "PC-021", title: "ค่าถ่ายเอกสาร", requester: "Nack", amount: 180, status: "cleared", date: "2026-03-01" },
];

export async function getPetty(): Promise<PettyOverview> {
  await delay();
  return { requests: structuredClone(MOCK) };
}
