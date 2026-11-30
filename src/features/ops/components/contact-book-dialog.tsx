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

export function ContactBookDialog({
  open,
  onOpenChange,
  customers,
  initialSearch = "",
  onEditCustomer,
}: ContactBookDialogProps) {
  const { tCommon } = { tCommon: useTranslation("common").t };
  const [search, setSearch] = useState(initialSearch);
  const [branchFilter, setBranchFilter] = useState("");

  useEffect(() => {
    if (open) {
      setSearch(initialSearch);
      setBranchFilter("");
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
    return [...map.entries()];
  }, [filtered]);

  const totalContacts = filtered.reduce((sum, c) => sum + c.contacts.length, 0);
  const missingContacts = filtered.filter((c) => c.contacts.length === 0).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="ops-dialog !max-w-[860px] max-h-[90vh] overflow-hidden p-0">
        <div
          className="px-5 py-3.5 text-white"
          style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)" }}
        >
          <DialogTitle className="text-base font-bold text-white">
            👥 Customer Contact Book
          </DialogTitle>
          <DialogDescription className="mt-0.5 text-xs text-indigo-100">
            Select customer → Select branch → See who to contact and phone number
          </DialogDescription>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-4 max-h-[calc(90vh-120px)]">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              className="search-input flex-1 min-w-[220px]"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Search customer / branch / contact name / phone"
            />
            <select
              className={`${FILTER_SELECT_CLASS} min-w-[170px]`}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
            >
              <option value="">All branches</option>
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
              📤 Export
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">Customers</div>
              <div className="text-lg font-bold">{grouped.length}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">Branches</div>
              <div className="text-lg font-bold">{filtered.length}</div>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">Contacts</div>
              <div className="text-lg font-bold text-emerald-700">{totalContacts}</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <div className="text-[11px] text-muted-foreground">⚠ No contacts</div>
              <div className="text-lg font-bold text-amber-700">{missingContacts}</div>
            </div>
          </div>

          <div className="space-y-2.5">
            {grouped.slice(0, 100).map(([custName, items]) => {
              const custContactCount = items.reduce((sum, x) => sum + x.contacts.length, 0);
              return (
                <div key={custName} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800">
                    <span>▾ {custName}</span>
                    <span className="font-medium text-slate-500">
                      📄 {items.length} branch · 👥 {custContactCount}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((c) => (
                      <div key={c.id} className="space-y-1.5 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="rounded bg-pink-50 px-2 py-0.5 font-medium text-pink-700">
                              📍 {c.branch || "No branch specified"}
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
                            ✎ Edit contacts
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
                            ⚠ No contacts yet — Click &quot;Edit&quot; to add one
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {grouped.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No matching customers found.</div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-border px-5 py-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {tCommon("close", { defaultValue: "Close" })}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
