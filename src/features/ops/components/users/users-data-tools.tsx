import { useRef, useState } from "react";
import { toast } from "sonner";

import type { UsersActor } from "@/features/ops/lib/use-users-actor";
import { downloadTextFile, str, type Doc } from "@/features/ops/lib/ops-collections";
import { mergeIntoCollection } from "@/shared/services/staff-user.service";
import { storeList } from "@/shared/services/store.service";

interface UsersDataToolsProps {
  actor: UsersActor;
}

const DOC_PREFIX: Record<string, string> = { SO: "SO", SN: "SN", SX: "SX", SF: "SF", SS: "SS", SD: "SD", Stock: "STOCK" };

const BILL_ROUTES = [
  { re: /ptg/i, billingMethod: "ระบบGR+VRM", requiresGR: true, requiresCapex: false, requiresMail: false },
  { re: /minor/i, billingMethod: "วางบิลระบบCapex", requiresGR: false, requiresCapex: true, requiresMail: false },
  { re: /\bmk\b|central|crg|crc|cpn/i, billingMethod: "ต้องมีเอกสารตอบรับทางเมล", requiresGR: false, requiresCapex: false, requiresMail: true },
];
const BILL_ROUTE_DEFAULT = { billingMethod: "ทั่วไปรูป+ใบส่งมอบ+พีโอ", requiresGR: false, requiresCapex: false, requiresMail: false };

function billRoute(name: string) {
  const match = BILL_ROUTES.find((r) => r.re.test(name));
  if (!match) return { ...BILL_ROUTE_DEFAULT };
  const { billingMethod, requiresGR, requiresCapex, requiresMail } = match;
  return { billingMethod, requiresGR, requiresCapex, requiresMail };
}

/** Branch names that wrongly start with an SO number, with the cleaned value. */
function branchCleanList(projects: Doc[]) {
  return projects.flatMap((p) => {
    const cur = str(p.branch);
    const cleaned = cur.replace(/^SO\s*\d+\s*/i, "").trim();
    return cur && cleaned !== cur ? [{ id: String(p.id), doc: str(p.docNumber), cust: str(p.customer), cur, cleaned }] : [];
  });
}

const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
const today = () => new Date().toISOString().slice(0, 10);

export function UsersDataTools({ actor }: UsersDataToolsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [log, setLog] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      const message = (error as Error).message;
      setLog(`❌ ไม่สำเร็จ · 失败: ${message}`);
      toast.error(`ไม่สำเร็จ · 失败: ${message}`);
    } finally {
      setBusy(false);
    }
  }

  const adminOnly = () => {
    if (!actor.isAdmin) toast.error("เฉพาะผู้ดูแล · 仅管理员");
    return actor.isAdmin;
  };

  // The spreadsheet import / master export need the old client's XLSX engine, which this app does not ship.
  const notAvailable = () =>
    toast.error("ยังใช้ไม่ได้ในเว็บใหม่ กรุณาใช้เว็บเดิม · 新版暂不支持, 请用旧版网站操作");

  async function batchBillRoute() {
    if (!adminOnly()) return;
    const [customers, groups] = await Promise.all([storeList("customers"), storeList("groups")]);
    const targets = customers.filter((c) => str(c.group));
    if (!targets.length) return void toast.error("ไม่มีลูกค้าที่มีกลุ่ม · 没有有组别的客户");
    const groupName = (c: Doc) => {
      const value = str(c.group);
      const g = groups.find((x) => x.groupCode === value || x.id === value || x.groupName === value);
      return str(g?.groupName) || value;
    };
    const tally: Record<string, number> = {};
    targets.forEach((c) => {
      const method = billRoute(groupName(c)).billingMethod;
      tally[method] = (tally[method] || 0) + 1;
    });
    const lines = Object.entries(tally).map(([k, v]) => `  • ${k} : ${v} 个`).join("\n");
    if (!window.confirm(`จะอัปเดตวิธีวางบิลตามกลุ่ม ${targets.length} ราย · 将按组别更新 ${targets.length} 个客户的放单方式:\n${lines}\n\n(并同步设置对应组别) 确定吗?`)) {
      return setLog("ยกเลิกแล้ว · 已取消");
    }
    await mergeIntoCollection(
      "customers",
      customers,
      targets.map((c) => ({ id: String(c.id), patch: billRoute(groupName(c)) })),
      (done) => setLog(`กำลังอัปเดตลูกค้า·更新客户 ${done}/${targets.length}…`),
    );
    const matched = groups.filter((g) => BILL_ROUTES.some((r) => r.re.test(str(g.groupName || g.groupCode))));
    await mergeIntoCollection(
      "groups",
      groups,
      matched.map((g) => ({ id: String(g.id), patch: billRoute(str(g.groupName || g.groupCode)) })),
    );
    setLog(`✅ เสร็จ · 完成！更新 ${targets.length} 个客户 + ${matched.length} 个组别的放单方式。`);
    toast.success(`✓ ตั้งค่าเสร็จ ${targets.length} ราย · 批量设置完成 ${targets.length} 个客户`);
    actor.log("update", "customer", `bill-route x${targets.length}`, "批量设置放单方式(按组)");
  }

  async function fixPrefix() {
    if (!adminOnly()) return;
    const projects = await storeList("projects");
    const hasPrefix = (s: string) => /^(QT|STOCK|SO|SN|SX|SF|SS)\s*\d/i.test(s);
    const updates = projects.flatMap((p) => {
      const patch: Record<string, unknown> = {};
      const so = str(p.docNumber);
      if (so && !hasPrefix(so)) patch.docNumber = (DOC_PREFIX[str(p.orderType)] || "SO") + so;
      const qt = str((p.stages as { QT?: { docNumber?: unknown } } | undefined)?.QT?.docNumber);
      if (qt && !hasPrefix(qt)) patch.stages = { QT: { docNumber: `QT${qt}` } };
      return Object.keys(patch).length ? [{ id: String(p.id), patch }] : [];
    });
    if (!updates.length) return void toast.success("✅ 没有需要补前缀的单 · ไม่มีที่ต้องแก้");
    const sample = updates
      .slice(0, 5)
      .map((u) => String(u.patch.docNumber || (u.patch.stages as { QT: { docNumber: string } } | undefined)?.QT.docNumber || ""))
      .join("、");
    if (!window.confirm(`จะเติม prefix เลขเอกสาร (QT/SO ฯลฯ) ${updates.length} ใบ · 将给 ${updates.length} 张单的单号补上前缀(QT/SO 等)。\n例如: ${sample}…\n\n确定吗?`)) return;
    await mergeIntoCollection("projects", projects, updates);
    toast.success(`✅ เติม prefix แล้ว ${updates.length} ใบ · 已补 ${updates.length} 张单的单号前缀`);
    actor.log("update", "project", `prefix x${updates.length}`, "补全单号前缀");
  }

  async function branchPreview() {
    if (!adminOnly()) return;
    const list = branchCleanList(await storeList("projects"));
    if (!list.length) return void toast.success("✅ 没有分店带 SO 号的单 · ไม่มีที่ต้องแก้");
    const rows = [["SO号", "客户", "当前分店(现)", "清理后分店(将改成)"], ...list.map((x) => [x.doc, x.cust, x.cur, x.cleaned])];
    downloadTextFile(`分店去SO号_预览_${list.length}单_${today()}.csv`, rows.map((row) => row.map(csvCell).join(",")).join("\r\n"));
    toast.success(`📤 ส่งออกพรีวิวแล้ว ${list.length} ใบ เช็คแล้วค่อยกด【ล้างจริง】 · 已导出预览: ${list.length} 张单。检查无误后点【执行清理】`);
  }

  async function branchRun() {
    if (!adminOnly()) return;
    const projects = await storeList("projects");
    const list = branchCleanList(projects);
    if (!list.length) return void toast.success("✅ 没有需要清理的 · ไม่มีที่ต้องแก้");
    if (!window.confirm(`จะล้างชื่อสาขา ${list.length} ใบ (ตัดเลข SO ข้างหน้าออก) · 将清理 ${list.length} 张单的分店(去掉前面 SO 号)。\n例如: "${list[0].cur}" → "${list[0].cleaned}"\n\n建议先点【预览导出】检查过。\n确定执行吗?`)) return;
    await mergeIntoCollection("projects", projects, list.map((x) => ({ id: x.id, patch: { branch: x.cleaned } })));
    toast.success(`✅ ล้างสาขาแล้ว ${list.length} ใบ · 已清理 ${list.length} 张单的分店`);
    actor.log("update", "project", `branch x${list.length}`, "分店去SO号");
  }

  const tool = (label: string, onClick: () => void, color?: string, borderColor?: string) => (
    <button type="button" className="btn-secondary" style={{ fontSize: 13, color, borderColor }} disabled={busy} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>🗂️ เครื่องมือข้อมูล (ผู้ดูแล) · 数据工具(管理员)</div>
      <div className="um-tool-row">
        <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ fontSize: 12 }} />
        {actor.isSuper ? (
          <button
            type="button"
            className="btn-danger"
            style={{ fontSize: 13 }}
            onClick={() => {
              if (!fileRef.current?.files?.[0]) return void toast.error("เลือกไฟล์ก่อน · 请先选文件");
              notAvailable();
            }}
          >
            📥 ล้างทั้งหมด+นำเข้า · 清空并导入(我的格式)
          </button>
        ) : null}
        {actor.isPaul ? tool("📤 ส่งออก · 一键导出(我的格式)", notAvailable) : null}
        {tool("🧾 ตั้งวิธีวางบิลเป็นชุด(ตามกลุ่ม) · 批量设置放单方式(按组)", () => void run(batchBillRoute), "#0369a1", "#7dd3fc")}
        {tool("🔤 เติมคำนำหน้าเลขเอกสาร(QT/SO…) · 补全单号前缀(QT/SO…)", () => void run(fixPrefix), "#7c3aed", "#c4b5fd")}
        {tool("🧹 ลบเลข SO ของสาขา·พรีวิวส่งออก · 分店去SO号·预览导出", () => void run(branchPreview), "#0369a1", "#7dd3fc")}
        {tool("🧹 ลบเลข SO ของสาขา·ล้างจริง · 分店去SO号·执行清理", () => void run(branchRun), "#b45309", "#fcd34d")}
      </div>
      <div style={{ fontSize: 11, color: "#9a3412", marginTop: 6 }}>⚠️ "清空并导入" 会先删除现有全部工单再导入，不可恢复 · จะลบงานทั้งหมดก่อนนำเข้า</div>
      <div style={{ fontSize: 12, color: "#334155", marginTop: 8, fontWeight: 600 }}>{log}</div>
    </>
  );
}
