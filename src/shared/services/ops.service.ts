import { delay } from "@/util/delay";

export interface Followup {
  id: string;
  customer: string;
  dept: string;
  owner: string;
  matter: string;
  followDate: string;
  dueDate: string;
  status: string;
  note: string;
}

export interface CustomerRow {
  id: string;
  code: string;
  name: string;
  branch: string;
  group: string;
  extra: string;
  contact: string;
  phone: string;
  address: string;
  note: string;
}

export interface GroupRow {
  id: string;
  color: string;
  code: string;
  name: string;
  desc: string;
  customers: number;
  jobs: number;
  note: string;
}

export interface ActivityRow {
  id: string;
  time: string;
  user: string;
  nick: string;
  dept: string;
  role: string;
  action: string;
  target: string;
  detail: string;
}

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  dept: string;
  role: string;
  perms: string;
  lastLogin: string;
}

export interface AssistantCard {
  id: string;
  emoji: string;
  title: string;
  zh: string;
  desc: string;
  href: string;
  meta: string;
}

export interface SupportTicket {
  id: string;
  from: string;
  topic: string;
  status: "open" | "done";
  when: string;
}

export interface OpsIssue {
  id: string;
  cat: string;
  title: string;
  owner: string;
  status: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  tags: string;
  body: string;
}

export interface PriceItem {
  id: string;
  item: string;
  size: string;
  brand: string;
  price: number;
  unit: string;
}

export interface OpsOverview {
  followups: Followup[];
  customers: CustomerRow[];
  groups: GroupRow[];
  activity: ActivityRow[];
  users: StaffUser[];
  assistant: AssistantCard[];
  support: SupportTicket[];
  opsIssues: OpsIssue[];
  knowledge: KnowledgeItem[];
  prices: PriceItem[];
}

const MOCK: OpsOverview = {
  followups: [
    { id: "f1", customer: "Central Pattana", dept: "ฝ่ายขาย", owner: "Paul", matter: "ตาม PO", followDate: "2026-03-21", dueDate: "2026-03-25", status: "open", note: "" },
    { id: "f2", customer: "KFC Siam", dept: "ฝ่ายบัญชี", owner: "Nack", matter: "ยอดวางบิลไม่ตรง", followDate: "2026-03-18", dueDate: "2026-03-20", status: "overdue", note: "ลูกค้าทัก" },
  ],
  customers: [
    { id: "c1", code: "C-001", name: "Minor Food Group", branch: "HQ", group: "MINOR", extra: "Capex", contact: "K.May", phone: "02-111-0000", address: "Bangkok", note: "" },
    { id: "c2", code: "C-002", name: "Central Pattana", branch: "CentralWorld", group: "CPN", extra: "", contact: "K.Ton", phone: "02-222-0000", address: "Bangkok", note: "" },
  ],
  groups: [
    { id: "g1", color: "bg-info", code: "MINOR", name: "Minor", desc: "F&B brands", customers: 12, jobs: 40, note: "Capex" },
    { id: "g2", color: "bg-success", code: "CPN", name: "Central Pattana", desc: "Malls", customers: 4, jobs: 9, note: "" },
  ],
  activity: [
    { id: "a1", time: "2026-03-23 09:12", user: "demo@hongta.local", nick: "Demo", dept: "บัญชี", role: "ผู้ใช้", action: "login", target: "—", detail: "เข้าสู่ระบบ" },
    { id: "a2", time: "2026-03-23 09:40", user: "demo@hongta.local", nick: "Demo", dept: "บัญชี", role: "ผู้ใช้", action: "update", target: "SO6901268", detail: "แก้ยอด IV" },
  ],
  users: [
    { id: "u-demo", email: "demo@hongta.local", name: "Demo Hongta", dept: "บัญชี", role: "ผู้ใช้", perms: "billing, rr", lastLogin: "2026-03-23" },
    { id: "u-new", email: "new@hongta.local", name: "New Staff", dept: "ขาย", role: "ผู้ใช้", perms: "billing", lastLogin: "—" },
  ],
  assistant: [
    { id: "tutor", emoji: "📖", title: "คู่มือการทำงาน", zh: "工作教程", desc: "สอนใช้ระบบทีละขั้น", href: "/assistant", meta: "เปิดดู·看教程" },
    { id: "kb", emoji: "📚", title: "คลังความรู้สินค้า", zh: "产品知识库", desc: "ตอบคำถามลูกค้า", href: "/assistant/knowledge", meta: "12 ข้อ·条" },
    { id: "price", emoji: "💰", title: "ราคากลาง / เสนอราคา", zh: "价格 / 报价", desc: "ราคาตามแบรนด์", href: "/assistant/prices", meta: "8 รายการ·项" },
    { id: "ops", emoji: "🗣", title: "ปัญหาที่พบในงาน", zh: "工作中遇到的问题", desc: "เขียนปัญหางาน/ขั้นตอน", href: "/ops-issues", meta: "เขียน/ดู" },
  ],
  support: [
    { id: "t1", from: "Nack", topic: "เปิด QT แล้วหาลูกค้าไม่เจอ", status: "open", when: "2026-03-22 10:12" },
    { id: "t2", from: "Oh", topic: "พิมพ์ใบสั่งผลิตไม่ได้", status: "done", when: "2026-03-20 16:40" },
  ],
  opsIssues: [
    { id: "oi1", cat: "เอกสาร", title: "ลูกค้าไม่เซ็น QT กลับ", owner: "Paul", status: "open" },
    { id: "oi2", cat: "ติดตั้ง", title: "ช่างเข้าหน้างานไม่ได้", owner: "Oh", status: "open" },
    { id: "oi3", cat: "บัญชี", title: "ยอด IV ไม่ตรง PO", owner: "Nack", status: "done" },
  ],
  knowledge: [
    { id: "k1", title: "ราคาสติ๊กเกอร์ตัด", tags: "สติ๊กเกอร์, ราคา", body: "สติ๊กเกอร์ตัดเริ่ม 320 บาท/ตร.ม. งานด่วนบวก 20%" },
    { id: "k2", title: "ป้ายไฟ LED รับประกัน", tags: "LED, รับประกัน", body: "ป้ายไฟ LED รับประกันหลอด 1 ปี โครง 2 ปี" },
    { id: "k3", title: "ระยะเวลาผลิตป้ายหน้าร้าน", tags: "ระยะเวลา, ป้าย", body: "ป้ายหน้าร้านมาตรฐาน 7–10 วันทำการ หลังแบบอนุมัติ" },
  ],
  prices: [
    { id: "pr1", item: "ป้ายไฟ LED", size: "120x60", brand: "Swensen's", price: 18500, unit: "ชุด" },
    { id: "pr2", item: "สติ๊กเกอร์ตัด", size: "ตร.ม.", brand: "ทั่วไป", price: 320, unit: "ตร.ม." },
    { id: "pr3", item: "เมนูบอร์ด", size: "90x60", brand: "The Coffee Club", price: 4200, unit: "แผ่น" },
  ],
};

export async function addKnowledge(item: Omit<KnowledgeItem, "id">): Promise<KnowledgeItem> {
  await delay();
  const created = { ...item, id: `k-${Date.now()}` };
  MOCK.knowledge.unshift(created);
  return { ...created };
}

export async function addPrice(item: Omit<PriceItem, "id">): Promise<PriceItem> {
  await delay();
  const created = { ...item, id: `pr-${Date.now()}` };
  MOCK.prices.unshift(created);
  return { ...created };
}

export async function getOps(): Promise<OpsOverview> {
  await delay();
  return structuredClone(MOCK);
}
