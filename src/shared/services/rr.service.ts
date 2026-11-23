import { delay } from "@/util/delay";

export type ProdStatus = "todo" | "doing" | "done";

export interface ProdUnit {
  id: string;
  jobId: string;
  doc: string;
  customer: string;
  desc: string;
  step: string;
  dept: string;
  status: ProdStatus;
  who: string;
}

export interface Installer {
  id: string;
  name: string;
  phone: string;
  idCard: string;
  team: string;
  zone: string;
  time: string;
  line: string;
  note: string;
}

export interface Subcontractor {
  id: string;
  name: string;
  phone: string;
  type: string;
  note: string;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  flow: string;
  price: number;
  unit: string;
  note: string;
}

export interface RrCatalog {
  units: ProdUnit[];
  installers: Installer[];
  subcontractors: Subcontractor[];
  products: CatalogProduct[];
}

const MOCK: RrCatalog = {
  units: [
    { id: "u1", jobId: "job-2", doc: "SO6901302", customer: "Central Pattana", desc: "บิลบอร์ดชั้น 1", step: "ออกแบบ · 设计", dept: "กราฟิก · 设计", status: "doing", who: "Gee" },
    { id: "u2", jobId: "job-4", doc: "SO6901199", customer: "The Coffee Club", desc: "ป้ายไฟ", step: "ตัด · 切割", dept: "ผลิต · 生产", status: "todo", who: "" },
    { id: "u3", jobId: "job-1", doc: "SO6901268", customer: "Minor Food Group", desc: "ป้ายหน้าร้าน", step: "พ่น · 喷绘", dept: "ผลิต · 生产", status: "done", who: "Oh" },
    { id: "u4", jobId: "job-4", doc: "SO6901199", customer: "The Coffee Club", desc: "ป้ายไฟ", step: "ประกอบ · 组装", dept: "ผลิต · 生产", status: "todo", who: "" },
  ],
  installers: [
    { id: "i1", name: "ลุงแดง", phone: "081-111-2222", idCard: "1-1100-00000-00-1", team: "นอก · 外包", zone: "กรุงเทพ", time: "กลางวัน", line: "uncle.red", note: "" },
    { id: "i2", name: "ทีมบริษัท A", phone: "02-222-3333", idCard: "", team: "บริษัท · 公司", zone: "ปริมณฑล", time: "ทั้งวัน", line: "ht.crew", note: "ช่างใน" },
  ],
  subcontractors: [
    { id: "s1", name: "ร้านพิมพ์ ABC", phone: "089-000-1111", type: "พ่น/พิมพ์ · 喷绘", note: "ส่ง 3 วัน" },
    { id: "s2", name: "กัดกรด สมบูรณ์", phone: "086-555-6666", type: "กัดกรด · 腐蚀", note: "" },
  ],
  products: [
    { id: "p1", sku: "SG-LED", name: "ป้ายไฟ LED", category: "ป้ายไฟ", flow: "ออกแบบ → ตัด → ประกอบ", price: 1850, unit: "ตร.ม.", note: "" },
    { id: "p2", sku: "STK-01", name: "สติ๊กเกอร์ตัด", category: "สติ๊กเกอร์", flow: "ออกแบบ → พิมพ์ → ตัด", price: 320, unit: "ตร.ม.", note: "" },
  ],
};

export async function getRrCatalog(): Promise<RrCatalog> {
  await delay();
  return structuredClone(MOCK);
}

export async function setProdUnitStatus(id: string, next: ProdStatus, who: string): Promise<ProdUnit> {
  await delay(120);
  const unit = MOCK.units.find((item) => item.id === id);
  if (!unit) throw new Error("unit not found");
  unit.status = next;
  unit.who = next === "todo" ? "" : who || unit.who;
  return { ...unit };
}
