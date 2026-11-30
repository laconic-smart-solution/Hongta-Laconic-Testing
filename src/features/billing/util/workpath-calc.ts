import {
  _ownerGroups,
  _ownerMatch,
  daysInCurrentStage,
  docLabel,
  isoDate,
  setLegacyData,
} from "@/features/billing/legacy/workpath.legacy";
import type { WpProject, WorkpathData } from "@/shared/services/workpath-legacy.service";

export type WpDeptKey = "sales" | "production" | "purchasing" | "accounting";
export type WpKind = "view" | "approve" | "recv" | "entry";
export type WpStatus = "normal" | "near" | "over";

export interface WpDept {
  k: WpDeptKey;
  c: string;
  tint: string;
  soft: string;
}
export interface WpNode {
  dep: WpDeptKey;
  key: string;
  ic: string;
  kind: WpKind;
  src?: string;
}

/** Testing `_WP_DEPTS` (colours verbatim). */
export const WP_DEPTS: WpDept[] = [
  { k: "sales", c: "#2563eb", tint: "#eff6ff", soft: "#bfdbfe" },
  { k: "production", c: "#16a34a", tint: "#f0fdf4", soft: "#bbf7d0" },
  { k: "purchasing", c: "#ea580c", tint: "#fff7ed", soft: "#fed7aa" },
  { k: "accounting", c: "#7c3aed", tint: "#faf5ff", soft: "#ddd6fe" },
];

/** Testing `_WP_NODES` (order, icon, kind, src verbatim; titles come from i18n by key). */
export const WP_NODES: WpNode[] = [
  { dep: "sales", key: "s-qtfollow", ic: "📞", kind: "view" },
  { dep: "sales", key: "s-prodhandoff", ic: "📦", kind: "recv" },
  { dep: "sales", key: "s-install", ic: "🗓", kind: "view" },
  { dep: "sales", key: "s-condreturn", ic: "📋", kind: "view" },
  { dep: "sales", key: "s-ret", ic: "↩", kind: "view" },
  { dep: "sales", key: "s-soedit", ic: "✏", kind: "approve" },
  { dep: "sales", key: "s-aftersales", ic: "🔧", kind: "view" },
  { dep: "sales", key: "s-cancelpending", ic: "⏳", kind: "view" },
  { dep: "sales", key: "s-rest", src: "s-all", ic: "📋", kind: "view" },
  { dep: "production", key: "p-recv", ic: "📥", kind: "recv" },
  { dep: "production", key: "p-torun", ic: "⏱", kind: "recv" },
  { dep: "production", key: "p-making", ic: "🏭", kind: "recv" },
  { dep: "production", key: "p-done", ic: "🏁", kind: "view" },
  { dep: "production", key: "p-condret", ic: "↩", kind: "view" },
  { dep: "production", key: "p-rework", ic: "🔧", kind: "view" },
  { dep: "production", key: "p-ret", ic: "🔙", kind: "view" },
  { dep: "production", key: "p-stock", ic: "📦", kind: "view" },
  { dep: "production", key: "p-design", ic: "📐", kind: "view" },
  { dep: "purchasing", key: "pu-toassign", ic: "🧰", kind: "view" },
  { dep: "purchasing", key: "pu-datealert", ic: "🔁", kind: "view" },
  { dep: "purchasing", key: "pu-fill", ic: "💵", kind: "view" },
  { dep: "purchasing", key: "pu-assigned", ic: "🚚", kind: "view" },
  { dep: "purchasing", key: "pu-settle", ic: "🧮", kind: "view" },
  { dep: "purchasing", key: "pu-settled", ic: "💸", kind: "view" },
  { dep: "purchasing", key: "pu-taxdocs", ic: "🧾", kind: "view" },
  { dep: "accounting", key: "a-accept", ic: "📥", kind: "approve" },
  { dep: "accounting", key: "a-ivwait", ic: "🧾", kind: "entry" },
  { dep: "accounting", key: "a-ivdone", ic: "📤", kind: "view" },
  { dep: "accounting", key: "a-capex", ic: "💰", kind: "view" },
  { dep: "accounting", key: "a-bi", ic: "💳", kind: "entry" },
  { dep: "accounting", key: "a-bi-bad", ic: "🚧", kind: "view" },
  { dep: "accounting", key: "a-re", ic: "🏦", kind: "entry" },
  { dep: "accounting", key: "a-aging", ic: "📊", kind: "view" },
  { dep: "accounting", key: "a-blacklist", ic: "🚫", kind: "view" },
  { dep: "accounting", key: "a-debt-month", ic: "📅", kind: "view" },
  { dep: "accounting", key: "a-debt-notdue", ic: "⏳", kind: "view" },
  { dep: "accounting", key: "a-debt", ic: "📌", kind: "view" },
  { dep: "accounting", key: "a-park", ic: "⏳", kind: "view" },
  { dep: "accounting", key: "a-cancelpending", ic: "⚠", kind: "view" },
  { dep: "accounting", key: "a-ret", ic: "🔙", kind: "view" },
];

export const WP_NEAR = 7;
export const WP_OVER = 14;
export const WP_STATUS_META: Record<WpStatus, { c: string; bg: string }> = {
  normal: { c: "#16a34a", bg: "#f0fdf4" },
  near: { c: "#b45309", bg: "#fffbeb" },
  over: { c: "#dc2626", bg: "#fef2f2" },
};

export const depOf = (k: WpDeptKey) => WP_DEPTS.find((d) => d.k === k) ?? WP_DEPTS[0];
export const statusOf = (p: WpProject): WpStatus => {
  const d = daysInCurrentStage(p);
  return d >= WP_OVER ? "over" : d >= WP_NEAR ? "near" : "normal";
};
export const daysOf = (p: WpProject): number => daysInCurrentStage(p);
export const docOf = (p: WpProject): string => docLabel(p);

const iso10 = (v: unknown) => {
  const s = isoDate(v as string);
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
export function jobDateISO(p: WpProject) {
  return iso10(p?.stages?.QT?.startDate || p?.startDate || "");
}
export function stageEnteredISO(p: WpProject) {
  return iso10(p?.stages?.[p.currentStage]?.startDate || p?.startDate || "");
}
export function dueISO(p: WpProject) {
  return iso10(p?.stages?.BI?.dueDate || "");
}
export function docsOf(p: WpProject) {
  const g = (k: string) => String(p?.stages?.[k]?.docNumber || "").trim();
  return [g("QT"), g("SO"), g("IV")].filter(Boolean).join(" / ") || docLabel(p);
}
export const detailOf = (p: WpProject) => String(p?.title || p?.brandTag || p?.note || "");

const compact = (s: string) => String(s || "").replace(/[\s\-./]/g, "");
function hay(p: WpProject) {
  const g = (k: string) => String(p.stages?.[k]?.docNumber || "");
  return [docLabel(p), p.docNumber, p.poNumber, g("QT"), g("SO"), g("PO"), g("AI"), g("IV"), g("BI"), g("PAID"), p.customer, p.customerCode, p.branch, p.primaryOwner, detailOf(p)]
    .map((x) => String(x || "").toLowerCase())
    .join(" ");
}
export function kwMatch(p: WpProject, kw: string) {
  const h = hay(p);
  const hc = compact(h);
  return kw
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((t) => {
      const tc = compact(t);
      return h.includes(t) || (tc && hc.includes(tc));
    });
}

export interface WpFilters {
  kw: string;
  from: string;
  to: string;
  owner: string;
  status: string;
}

export function applyFilters(items: WpProject[], f: WpFilters) {
  const kw = f.kw.trim().toLowerCase();
  return items.filter((p) => {
    if (!_ownerMatch(p.primaryOwner, f.owner)) return false;
    if (f.status && statusOf(p) !== f.status) return false;
    if (f.from || f.to) {
      const jd = jobDateISO(p);
      if (f.from && (!jd || jd < f.from)) return false;
      if (f.to && (!jd || jd > f.to)) return false;
    }
    if (kw && !kwMatch(p, kw)) return false;
    return true;
  });
}

/** Testing `_wpBuildItems`: normal nodes = the dashboard card's items; "rest" nodes drop jobs claimed by sibling nodes. */
export function buildItems(data: WorkpathData) {
  setLegacyData(data.projects, data.users);
  const pick = (key: string) => (data.itemIds[key] ?? []).map((id) => data.byId[id]).filter(Boolean);
  const map: Record<string, WpProject[]> = {};
  WP_NODES.forEach((n) => {
    if (!n.src) map[n.key] = pick(n.key);
  });
  WP_NODES.forEach((n) => {
    if (!n.src) return;
    const claimed = new Set<string>();
    WP_NODES.forEach((m) => {
      if (!m.src && m.dep === n.dep) (map[m.key] ?? []).forEach((p) => claimed.add(p.id));
    });
    map[n.key] = pick(n.src).filter((p) => !claimed.has(p.id));
  });
  return map;
}

export function ownerGroups(data: WorkpathData): Array<{ key: string; label: string; raws: string[]; known: boolean }> {
  setLegacyData(data.projects, data.users);
  return _ownerGroups(data.projects.map((p) => String(p.primaryOwner || "").trim()).filter(Boolean));
}

export type SortCol = "doc" | "customer" | "value" | "entered" | "days" | "status";
export function sortItems(items: WpProject[], col: SortCol, dir: "asc" | "desc") {
  const d = dir === "asc" ? 1 : -1;
  return items.slice().sort((a, b) => {
    if (col === "customer") return String(a.customer || "").localeCompare(String(b.customer || ""), "th") * d;
    if (col === "entered") return stageEnteredISO(a).localeCompare(stageEnteredISO(b)) * d;
    if (col === "doc") return docLabel(a).localeCompare(docLabel(b)) * d;
    let va: number;
    let vb: number;
    if (col === "value") {
      va = Number(a.value) || 0;
      vb = Number(b.value) || 0;
    } else if (col === "status") {
      const m = { normal: 0, near: 1, over: 2 };
      va = m[statusOf(a)];
      vb = m[statusOf(b)];
    } else {
      va = daysInCurrentStage(a);
      vb = daysInCurrentStage(b);
    }
    return (va - vb) * d;
  });
}

export function isDone(p: WpProject) {
  return p.status === "paid" || p.currentStage === "PAID" || !!p.closeStatus;
}
export { _ownerMatch as ownerMatch };
