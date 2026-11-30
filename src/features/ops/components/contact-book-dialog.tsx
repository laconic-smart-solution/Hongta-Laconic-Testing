import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { downloadTextFile, type CustomerRow } from "@/features/ops/lib/ops-collections";

interface ContactBookDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerRow[];
  initialSearch?: string;
  onEditCustomer: (customerId: string) => void;
}

const BOOK_COPY = {
  original: {
    title: "👥 สมุดผู้ติดต่อลูกค้า 客户联系簿",
    sub: "เลือกลูกค้า → เลือกสาขา → เห็นเลยว่าติดต่อใคร เบอร์อะไร · 选客户 → 选分店 → 马上看到找谁、电话多少",
    searchPh: "🔍 ค้นหา ชื่อลูกค้า / สาขา / ชื่อคน / เบอร์ · 搜 客户/分店/人名/电话",
    allBranches: "ทุกสาขา · 全部门店",
    export: "📤 ส่งออก · 导出报表",
    kCust: "ลูกค้า · 客户",
    kBranch: "สาขา · 分店",
    kContact: "ผู้ติดต่อ · 联系人",
    kMissing: "⚠ ยังไม่มีคน · 缺联系人",
    branchUnit: "สาขา",
    personUnit: "คน",
    noBranch: "ไม่ระบุสาขา · 不指定分店",
    editBtn: "✎ แก้ผู้ติดต่อ · 改",
    noContactMsg: "⚠ ยังไม่มีผู้ติดต่อ — กด「✎ แก้」ใส่ให้หน่อยน้า · 还没有联系人",
    empty: "ไม่พบลูกค้าที่ตรงกัน · 没有匹配的客户",
    close: "ปิด · 关闭",
  },
  th: {
    title: "👥 สมุดผู้ติดต่อลูกค้า",
    sub: "เลือกลูกค้า → เลือกสาขา → เห็นเลยว่าติดต่อใคร เบอร์อะไร",
    searchPh: "🔍 ค้นหา ชื่อลูกค้า / สาขา / ชื่อคน / เบอร์",
    allBranches: "ทุกสาขา",
    export: "📤 ส่งออก",
    kCust: "ลูกค้า",
    kBranch: "สาขา",
    kContact: "ผู้ติดต่อ",
    kMissing: "⚠ ยังไม่มีคน",
    branchUnit: "สาขา",
    personUnit: "คน",
    noBranch: "ไม่ระบุสาขา",
    editBtn: "✎ แก้ผู้ติดต่อ",
    noContactMsg: "⚠ ยังไม่มีผู้ติดต่อ — กด「✎ แก้ผู้ติดต่อ」เพื่อเพิ่ม",
    empty: "ไม่พบลูกค้าที่ตรงกัน",
    close: "ปิด",
  },
  zh: {
    title: "👥 客户联系簿",
    sub: "选客户 → 选分店 → 马上看到找谁、电话多少",
    searchPh: "🔍 搜 客户/分店/人名/电话",
    allBranches: "全部门店",
    export: "📤 导出报表",
    kCust: "客户",
    kBranch: "分店",
    kContact: "联系人",
    kMissing: "⚠ 缺联系人",
    branchUnit: "分店",
    personUnit: "人",
    noBranch: "不指定分店",
    editBtn: "✎ 改联系人",
    noContactMsg: "⚠ 还没有联系人 — 点击「✎ 改联系人」添加",
    empty: "没有匹配的客户",
    close: "关闭",
  },
  en: {
    title: "👥 Customer Contact Book",
    sub: "Select customer → Select branch → See who to contact and phone number",
    searchPh: "🔍 Search customer / branch / contact name / phone",
    allBranches: "All branches",
    export: "📤 Export",
    kCust: "Customers",
    kBranch: "Branches",
    kContact: "Contacts",
    kMissing: "⚠ No contacts",
    branchUnit: "branch",
    personUnit: "contacts",
    noBranch: "No branch specified",
    editBtn: "✎ Edit contacts",
    noContactMsg: "⚠ No contacts yet — Click \"Edit contacts\" to add one",
    empty: "No matching customers found.",
    close: "Close",
  },
} as const;

export function ContactBookDialog({
  open,
  onOpenChange,
  customers,
  initialSearch = "",
  onEditCustomer,
}: ContactBookDialogProps) {
  const { i18n } = useTranslation("common");
  const lang = (i18n.language in BOOK_COPY ? i18n.language : "original") as keyof typeof BOOK_COPY;
  const copy = BOOK_COPY[lang];

  const [search, setSearch] = useState(initialSearch);
  const [branchFilter, setBranchFilter] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) {
      setSearch(initialSearch);
      setBranchFilter("");
      setExpanded(new Set());
    }
  }, [open, initialSearch]);

  const branches = useMemo(() => {
    const set = new Set<string>();
    for (const c of customers) {
      if (c.branch) set.add(c.branch);
    }
    return [...set].sort((a, b) => a.localeCompare(b, "th"));
  }, [customers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (branchFilter && c.branch !== branchFilter) return false;
      if (!q) return true;
      const contactHay = c.contacts.map((ct) => `${ct.name} ${ct.position} ${ct.phone} ${ct.line}`).join(" ");
      return `${c.name} ${c.branch} ${c.code} ${c.contact} ${c.phone} ${contactHay}`.toLowerCase().includes(q);
    });
  }, [customers, branchFilter, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, CustomerRow[]>();
    for (const c of filtered) {
      const key = c.name || "-";
      const list = map.get(key) ?? [];
      list.push(c);
      map.set(key, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "th"));
  }, [filtered]);

  const totalContacts = filtered.reduce((sum, c) => sum + c.contacts.length, 0);
  const missingContacts = filtered.filter((c) => c.contacts.length === 0).length;
  const autoExpand = search.trim().length > 0;

  function toggleGroup(name: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ops-dialog !max-w-[860px] max-h-[90vh] overflow-hidden p-0">
        <div
          className="px-5 py-3.5 text-white"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
        >
          <DialogTitle className="text-base font-bold text-white">{copy.title}</DialogTitle>
          <DialogDescription className="mt-0.5 text-xs text-indigo-100">{copy.sub}</DialogDescription>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-4 max-h-[calc(90vh-125px)]">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              className="search-input flex-1 min-w-[220px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.searchPh}
            />
            <select
              className={`${FILTER_SELECT_CLASS} min-w-[170px]`}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
            >
              <option value="">{copy.allBranches}</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                const headers = ["Code", "Customer", "Branch", "Contact", "Position", "Phone", "LINE"];
                const rows = filtered.flatMap((c) =>
                  (c.contacts.length ? c.contacts : [{ name: c.contact, position: "", phone: c.phone, line: "" }]).map(
                    (ct) =>
                      [c.code, c.name, c.branch, ct.name, ct.position, ct.phone || c.phone, ct.line]
                        .map((v) => `"${String(v || "").replaceAll('"', '""')}"`)
                        .join(","),
                  ),
                );
                downloadTextFile(`contact-book_${new Date().toISOString().slice(0, 10)}.csv`, [headers.join(","), ...rows].join("\n"));
              }}
            >
              {copy.export}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{copy.kCust}</div>
              <div className="text-lg font-bold">{grouped.length.toLocaleString()}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{copy.kBranch}</div>
              <div className="text-lg font-bold">{filtered.length.toLocaleString()}</div>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{copy.kContact}</div>
              <div className="text-lg font-bold text-emerald-700">{totalContacts.toLocaleString()}</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">{copy.kMissing}</div>
              <div className="text-lg font-bold text-amber-700">{missingContacts.toLocaleString()}</div>
            </div>
          </div>

          <div className="space-y-2">
            {grouped.slice(0, 120).map(([custName, items]) => {
              const custContactCount = items.reduce((sum, x) => sum + x.contacts.length, 0);
              const isOpen = autoExpand || expanded.has(custName);
              return (
                <div key={custName} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => toggleGroup(custName)}
                    className="flex w-full items-center justify-between bg-slate-50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    <span>
                      {isOpen ? "▾" : "▸"} {custName}
                    </span>
                    <span className="font-medium text-slate-500">
                      🏬 {items.length} {copy.branchUnit} · 👥 {custContactCount} {copy.personUnit}
                    </span>
                  </button>
                  {isOpen ? (
                    <div className="divide-y divide-slate-100">
                      {items.map((c) => (
                        <div key={c.id} className="space-y-1.5 px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="rounded bg-pink-50 px-2 py-0.5 font-medium text-pink-700">
                                📍 {c.branch || copy.noBranch}
                              </span>
                              <span className="font-mono text-[11px] text-muted-foreground">{c.code}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChange(false);
                                onEditCustomer(c.id);
                              }}
                              className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              {copy.editBtn}
                            </button>
                          </div>
                          {c.contacts.length > 0 ? (
                            <div className="space-y-1 pl-1 text-xs text-slate-700">
                              {c.contacts.map((ct, idx) => (
                                <div key={idx} className="flex flex-wrap items-center gap-x-2">
                                  <b>{ct.name || "—"}</b>
                                  {ct.position ? <span className="text-slate-500">({ct.position})</span> : null}
                                  {ct.phone ? (
                                    <a href={`tel:${ct.phone}`} className="text-primary hover:underline">
                                      {ct.phone}
                                    </a>
                                  ) : null}
                                  {ct.line ? <span className="text-emerald-700">LINE: {ct.line}</span> : null}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-800">
                              {copy.noContactMsg}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
            {grouped.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">{copy.empty}</div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-start border-t border-border px-5 py-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {copy.close}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
