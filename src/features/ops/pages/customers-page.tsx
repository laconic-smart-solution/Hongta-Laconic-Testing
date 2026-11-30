import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { CustomerDialog } from "@/features/ops/components/customer-dialog";
import {
  CUST_TEMPLATE_HEADERS,
  downloadTextFile,
  findCol,
  mapCustomer,
  mapGroup,
  parseCsvText,
  safeDocId,
} from "@/features/ops/lib/ops-collections";
import { useSession } from "@/shared/queries/auth.query";
import { useStoreBatch, useStoreDocs, useStoreRemove, useStoreSave } from "@/shared/queries/store.query";

export function CustomersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const customersQ = useStoreDocs("customers");
  const groupsQ = useStoreDocs("groups");
  const save = useStoreSave("customers");
  const remove = useStoreRemove("customers");
  const batchCust = useStoreBatch("customers");
  const batchGroup = useStoreBatch("groups");
  const { data: session } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [bookOpen, setBookOpen] = useState(false);

  const groups = useMemo(() => (groupsQ.data ?? []).map(mapGroup), [groupsQ.data]);
  const groupColor = useMemo(() => Object.fromEntries(groups.map((g) => [g.code, g.color])), [groups]);
  const customers = useMemo(() => (customersQ.data ?? []).map(mapCustomer), [customersQ.data]);
  const rows = useMemo(() => {
    let list = customers;
    if (groupFilter) list = list.filter((row) => row.group === groupFilter);
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.code} ${row.name} ${row.branch} ${row.phone} ${row.contact}`.toLowerCase().includes(q));
  }, [customers, groupFilter, query]);

  const withContact = customers.filter((row) => row.contact || row.contacts.length).length;
  const needsCapex = customers.filter((row) => row.requiresCapex || row.requiresGR).length;
  const editing = editingId ? customers.find((row) => row.id === editingId) ?? null : null;

  if (customersQ.isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;

  return (
    <div>
      <PageHead crumb={t("cust.crumb")} title={t("cust.title")} subtitle={t("cust.sub")} />
      <KpiGrid
        items={[
          { key: "all", label: t("cust.kpi_all"), value: customers.length.toLocaleString(), hint: t("cust.kpi_all_unit"), tone: "total" },
          { key: "g", label: t("cust.kpi_groups"), value: String(groups.length), hint: t("cust.kpi_groups_unit"), tone: "amount" },
          { key: "c", label: t("cust.kpi_contact"), value: String(withContact), hint: t("cust.kpi_contact_unit"), tone: "done" },
          { key: "x", label: t("cust.kpi_capex"), value: String(needsCapex), hint: t("cust.kpi_capex_unit"), tone: "wait" },
        ]}
      />
      <div className="sd-filter-bar">
        <button type="button" className="btn-primary btn-contact-book" onClick={() => setBookOpen((v) => !v)}>👥 {t("cust.book")}</button>
        <button type="button" className="btn-primary" onClick={() => { setEditingId(null); setOpen(true); }}>+ {t("cust.add")}</button>
        <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>📥 {t("cust.import")}</button>
        <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void importCsv(file); }} />
        <button
          type="button"
          className="btn-secondary"
          onClick={() => downloadTextFile("customer-template.csv", CUST_TEMPLATE_HEADERS.join(",") + "\n")}
        >
          📋 {t("cust.template")}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            const headers = ["รหัสลูกค้า","ชื่อลูกค้า","สาขา","กลุ่ม","ที่อยู่","โทรศัพท์","เลขประจำตัวผู้เสียภาษี","พนักงานขาย","เครดิต","ผู้ติดต่อ","ต้อง Capex","ต้อง GR","หมายเหตุ"];
            const body = rows.map((row) => [row.code, row.name, row.branch, row.group, row.address, row.phone, row.taxId, row.salesperson, row.creditDays || row.creditTerm, row.contact, row.requiresCapex ? "ใช่" : "", row.requiresGR ? "ใช่" : "", row.notes].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","));
            downloadTextFile(`รายชื่อลูกค้า_${new Date().toISOString().slice(0, 10)}.csv`, [headers.join(","), ...body].join("\n"));
            toast.success(t("users.export_ok"));
          }}
        >
          📤 {t("cust.export")}
        </button>
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("cust.search")} />
        <select className={FILTER_SELECT_CLASS} value={groupFilter} onChange={(event) => setGroupFilter(event.target.value)}>
          <option value="">{t("cust.all_group")}</option>
          {groups.map((g) => <option key={g.id} value={g.code}>{g.name || g.code}</option>)}
        </select>
        <button type="button" className="btn-secondary" onClick={() => { setQuery(""); setGroupFilter(""); }}>{t("cust.reset")}</button>
      </div>
      {bookOpen ? (
        <div className="mb-3 rounded-[10px] border border-border bg-card p-3">
          <div className="mb-2 text-[13px] font-bold">👥 {t("cust.book")}</div>
          <div className="sd-table-wrap" style={{ maxHeight: 360, minHeight: 120 }}>
            <table className="sd-table">
              <thead>
                <tr>
                  <th>{t("cust.col_name")}</th>
                  <th>{t("cust.col_contact")}</th>
                  <th>{t("cust.col_phone")}</th>
                  <th>{t("cust.col_group")}</th>
                </tr>
              </thead>
              <tbody>
                {customers.flatMap((row) => (row.contacts.length ? row.contacts : [{ name: row.contact, phone: row.phone, position: "" }]).map((c, i) => (
                  <tr key={`${row.id}-${i}`}>
                    <td>{row.name}</td>
                    <td>{c.name || "—"}{c.position ? ` (${c.position})` : ""}</td>
                    <td>{c.phone || row.phone || "—"}</td>
                    <td>{row.group || "—"}</td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      <div className="sd-table-wrap">
        <table className="sd-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>{t("cust.col_code")}</th>
              <th>{t("cust.col_name")}</th>
              <th>{t("cust.col_branch")}</th>
              <th>{t("cust.col_group")}</th>
              <th>{t("cust.col_special")}</th>
              <th>{t("cust.col_contact")}</th>
              <th>{t("cust.col_phone")}</th>
              <th>{t("cust.col_address")}</th>
              <th>{t("cust.col_note")}</th>
              <th>{t("cust.col_actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id}>
                <td>{index + 1}</td>
                <td>{row.code}</td>
                <td>{row.name}</td>
                <td>{row.branch || "—"}</td>
                <td>
                  {row.group ? (
                    <span className="cust-group-pill" style={{ background: groupColor[row.group] || "#e2e8f0" }}>{row.group}</span>
                  ) : "—"}
                </td>
                <td>{row.extra || "—"}</td>
                <td>{row.contact || "—"}</td>
                <td>{row.phone || "—"}</td>
                <td>{row.address || "—"}</td>
                <td>{row.notes || "—"}</td>
                <td>
                  <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: "4px 8px" }} onClick={() => { setEditingId(row.id); setOpen(true); }}>✏</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <div className="sd-empty">{t("cust.empty")}</div> : null}
      </div>
      <div className="sd-footer">{t("cust.footer", { shown: rows.length, total: customers.length })}</div>
      <CustomerDialog
        open={open}
        onOpenChange={setOpen}
        row={editing}
        groups={groups}
        saving={save.isPending}
        onSave={(input) => {
          if (!input.code || !input.name) { toast.error(t("cust.need_code_name")); return; }
          if (!input.group) { toast.error(t("cust.need_group")); return; }
          const id = input.id || safeDocId(input.code);
          const body: Record<string, unknown> = {
            customerCode: input.code,
            customerName: input.name,
            branch: input.branch,
            group: input.group,
            address: input.address,
            email: input.email,
            notes: input.notes,
            billingMethod: input.billingMethod,
            requiresCapex: input.billingMethod === "วางบิลระบบCapex",
            requiresGR: input.billingMethod === "ระบบGR+VRM",
            requiresMail: input.billingMethod === "ต้องมีเอกสารตอบรับทางเมล",
            noBilling: input.billingMethod === "จ่ายตรงไม่ต้องวางบิล",
            requiresPO: input.requiresPO,
            requirePO: input.requiresPO,
            updatedAt: new Date().toISOString(),
            updatedBy: session?.displayName || session?.email || "",
          };
          if (!input.id) {
            body.createdAt = new Date().toISOString();
            body.createdBy = session?.displayName || session?.email || "";
          }
          void save.mutateAsync({ id, body }).then(() => {
            toast.success(input.id ? t("cust.saved") : t("cust.added"));
            setOpen(false);
          }).catch(() => toast.error(tCommon("error")));
        }}
        onDelete={(id) => {
          void remove.mutateAsync(id).then(() => { toast.success(t("cust.deleted")); setOpen(false); }).catch(() => toast.error(tCommon("error")));
        }}
      />
    </div>
  );

  async function importCsv(file: File) {
    if (!/\.csv$/i.test(file.name) && file.type !== "text/csv") {
      toast.error(t("cust.use_csv_template"));
      return;
    }
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (!parsed.length) { toast.error(t("cust.import_empty")); return; }
    const first = parsed[0];
    const codeCol = findCol(first, /รหัส|code/i);
    const nameCol = findCol(first, /ชื่อ.*ลูกค้า|ชื่อลูกค้า|customer.?name|name/i);
    if (!codeCol || !nameCol) { toast.error(t("cust.import_cols")); return; }
    const branchCol = findCol(first, /สาขา|branch/);
    const groupCol = findCol(first, /กลุ่ม|group/);
    const addrCol = findCol(first, /ที่อยู่|address/);
    const phoneCol = findCol(first, /โทร|phone|tel/);
    const taxCol = findCol(first, /ภาษี|tax/);
    const salesCol = findCol(first, /พนักงาน|ขาย|sales/);
    const creditCol = findCol(first, /เครดิต|credit/);
    const ctNameCol = findCol(first, /ผู้ติดต่อ/) && !/ตำแหน่ง|มือถือ/.test(findCol(first, /ผู้ติดต่อ/) || "") ? findCol(first, /ผู้ติดต่อ/) : findCol(first, /ผู้ติดต่อ|contact/);
    const existing = new Set(customers.map((row) => row.id));
    const existingGroups = new Set(groups.map((g) => g.id));
    const groupItems: Array<{ id: string; data: Record<string, unknown> }> = [];
    const custItems: Array<{ id: string; data: Record<string, unknown> }> = [];
    let skipped = 0;
    const who = session?.displayName || session?.email || "import";
    const now = new Date().toISOString();
    for (const row of parsed) {
      const code = (row[codeCol] || "").trim();
      if (!code) { skipped += 1; continue; }
      const id = safeDocId(code);
      if (existing.has(id)) { skipped += 1; continue; }
      const groupName = groupCol ? (row[groupCol] || "").trim() : "";
      if (groupName) {
        const gid = safeDocId(groupName);
        if (!existingGroups.has(gid) && !groupItems.some((item) => item.id === gid)) {
          groupItems.push({ id: gid, data: { groupCode: groupName, groupName, description: "", notes: "", color: "#fef3c7", createdAt: now, createdBy: who, updatedAt: now, updatedBy: who } });
        }
      }
      const contactName = ctNameCol ? (row[ctNameCol] || "").trim() : "";
      const phone = phoneCol ? (row[phoneCol] || "").trim() : "";
      custItems.push({
        id,
        data: {
          customerCode: code,
          customerName: (row[nameCol] || "").trim(),
          branch: branchCol ? (row[branchCol] || "").trim() : "",
          group: groupName,
          address: addrCol ? (row[addrCol] || "").trim() : "",
          phone,
          taxId: taxCol ? (row[taxCol] || "").trim() : "",
          salesperson: salesCol ? (row[salesCol] || "").trim() : "",
          creditTerm: creditCol ? (row[creditCol] || "").trim() : "",
          contactName,
          contacts: contactName || phone ? [{ name: contactName, position: "", phone, line: "", note: "" }] : [],
          notes: "",
          requiresCapex: false,
          requiresGR: false,
          importedFrom: "csv",
          importedAt: now,
          createdAt: now,
          createdBy: who,
          updatedAt: now,
          updatedBy: who,
        },
      });
      existing.add(id);
    }
    try {
      if (groupItems.length) await batchGroup.mutateAsync(groupItems);
      const chunk = 200;
      for (let i = 0; i < custItems.length; i += chunk) {
        await batchCust.mutateAsync(custItems.slice(i, i + chunk));
      }
      toast.success(t("cust.import_ok", { added: custItems.length, skipped }));
    } catch {
      toast.error(tCommon("error"));
    }
  }
}
