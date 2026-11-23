export const ORDER_TYPES = [
  { value: "SO", label: "SO · ขาย/ติดตั้ง 销售/安装单" },
  { value: "SN", label: "SN · ขาย/ติดตั้ง 销售/安装单" },
  { value: "SX", label: "SX · ซ่อมบำรุง 维修单" },
  { value: "SF", label: "🆓 SF · งานฟรี/ตัวอย่าง 免费单/样品" },
  { value: "SS", label: "🔍 SS · ดูหน้างาน/สำรวจ 看现场/勘察" },
  { value: "SD", label: "🛠 SD · ของเสียทำใหม่ 损坏重做单" },
  { value: "Stock", label: "📦 Stock · สต๊อก 库存单" },
] as const;

export type OrderType = (typeof ORDER_TYPES)[number]["value"];
export type InstallMode = "" | "install" | "none" | "delivery";

export const JOB_OWNERS = ["Nack", "Paul", "Oh"] as const;
