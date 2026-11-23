import { delay } from "@/util/delay";

export interface WarehouseItem {
  id: string;
  sku: string;
  name: string;
  qty: number;
  unit: string;
  location: string;
}

export interface WarehouseMove {
  id: string;
  date: string;
  type: "in" | "out";
  sku: string;
  name: string;
  qty: number;
  reason: string;
  so: string;
}

export interface WarehouseOverview {
  items: WarehouseItem[];
  moves: WarehouseMove[];
}

const MOCK: WarehouseOverview = {
  items: [
    { id: "w1", sku: "ACM-3", name: "อะคริลิก 3mm", qty: 48, unit: "แผ่น", location: "A-01" },
    { id: "w2", sku: "LED-12", name: "ไฟ LED 12V", qty: 120, unit: "ม้วน", location: "B-04" },
    { id: "w3", sku: "VINYL", name: "วินิลตัด", qty: 8, unit: "ม้วน", location: "C-02" },
  ],
  moves: [
    { id: "m1", date: "2026-03-18", type: "in", sku: "ACM-3", name: "อะคริลิก 3mm", qty: 20, reason: "รับเข้าซื้อ", so: "" },
    { id: "m2", date: "2026-03-19", type: "out", sku: "LED-12", name: "ไฟ LED 12V", qty: 4, reason: "เบิกผลิต", so: "SO6901199" },
  ],
};

export async function getWarehouse(): Promise<WarehouseOverview> {
  await delay();
  return structuredClone(MOCK);
}
