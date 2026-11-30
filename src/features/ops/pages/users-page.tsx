import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { isAdminUser, isSuperAdmin } from "@/features/ops/lib/qt-approver";
import { formatWhen, mapStaffUser, str } from "@/features/ops/lib/ops-collections";
import { usePasswordAdmin } from "@/shared/queries/ops.query";
import { useSession } from "@/shared/queries/auth.query";
import { useStoreDoc, useStoreDocs, useStoreSave } from "@/shared/queries/store.query";

// isPaulApprover is in approvers; keep a thin alias if the helper file doesn't export isPaulApproverSuper
function canSeeAdmin(email?: string | null, role?: string | null) {
  return isAdminUser(email, role);
}

export function UsersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data: session } = useSession();
  const usersQ = useStoreDocs("users");
  const mobileQ = useStoreDocs("mobileUsage");
  const networkQ = useStoreDoc("settings", "network");
  const saveNetwork = useStoreSave("settings");
  const seed = usePasswordAdmin();
  const [query, setQuery] = useState("");
  const [statsDate, setStatsDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statsOpen, setStatsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const statsQ = useStoreDoc("loginStats", statsDate, statsOpen);

  const users = useMemo(() => (usersQ.data ?? []).map(mapStaffUser), [usersQ.data]);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((row) => `${row.email} ${row.name} ${row.dept} ${row.role}`.toLowerCase().includes(q));
  }, [query, users]);

  const admin = canSeeAdmin(session?.email, session?.roleCode);
  const superAdmin = isSuperAdmin(session?.email);
  const officeIps = useMemo(() => {
    const raw = networkQ.data?.officeIPs;
    return Array.isArray(raw) ? raw.map((item) => str(item)).filter(Boolean) : [];
  }, [networkQ.data]);

  const statsRows = useMemo(() => {
    const raw = (statsQ.data?.users ?? {}) as Record<string, Record<string, unknown>>;
    return Object.values(raw)
      .map((r) => ({
        name: str(r.name || r.email),
        department: str(r.department),
        device: str(r.device),
        loads: Number(r.loads) || 0,
        reloads: Number(r.reloads) || 0,
      }))
      .sort((a, b) => b.loads - a.loads);
  }, [statsQ.data]);

  const mobileRows = useMemo(() => {
    const list = [...(mobileQ.data ?? [])];
    return list
      .map((doc) => ({
        when: formatWhen(doc.createdAt ?? doc.at),
        name: str(doc.name || doc.email),
        department: str(doc.department),
        ua: str(doc.ua),
      }))
      .slice(0, 200);
  }, [mobileQ.data]);

  if (usersQ.isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;

  function noEndpoint() {
    toast.message(t("users.toast_no_endpoint"));
  }

  return (
    <div>
      <PageHead crumb={t("users.crumb")} title={t("users.title")} subtitle={t("users.sub")} />
      {admin ? (
        <div className="users-admin-panel">
          <div className="mb-2 text-[14px] font-bold">🗂️ {t("users.tools")}</div>
          <div className="flex flex-wrap items-center gap-2.5">
            <input type="file" accept=".xlsx,.xls" style={{ fontSize: 12 }} onChange={() => noEndpoint()} />
            <button type="button" className="btn-danger" style={{ fontSize: 13 }} onClick={noEndpoint}>{t("users.migrate_import")}</button>
            <button type="button" className="btn-secondary" style={{ fontSize: 13 }} onClick={noEndpoint}>{t("users.export_master")}</button>
            <button type="button" className="btn-secondary" style={{ fontSize: 13, color: "#0369a1", borderColor: "#7dd3fc" }} onClick={noEndpoint}>{t("users.bill_route_batch")}</button>
            <button type="button" className="btn-secondary" style={{ fontSize: 13, color: "#7c3aed", borderColor: "#c4b5fd" }} onClick={noEndpoint}>{t("users.fix_prefix")}</button>
            <button type="button" className="btn-secondary" style={{ fontSize: 13, color: "#0369a1", borderColor: "#7dd3fc" }} onClick={noEndpoint}>{t("users.branch_preview")}</button>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 13, color: "#b45309", borderColor: "#fcd34d" }}
              onClick={() => {
                if (!window.confirm(t("users.branch_run"))) return;
                noEndpoint();
              }}
            >
              {t("users.branch_run")}
            </button>
          </div>
          <div className="mt-1.5 text-[11px] text-[#9a3412]">{t("users.tools_warn")}</div>

          <div className="mt-3.5 border-t border-dashed border-slate-200 pt-3">
            <div className="mb-1 text-[13px] font-bold">📊 {t("users.stats_title")}</div>
            <div className="mb-2 text-[11px] text-muted-foreground">{t("users.stats_hint")}</div>
            <div className="flex flex-wrap items-center gap-2.5">
              <input type="date" className="search-input" style={{ maxWidth: 170 }} value={statsDate} onChange={(event) => setStatsDate(event.target.value)} />
              <button type="button" className="btn-secondary" style={{ fontSize: 13, color: "#4338ca", borderColor: "#c7d2fe" }} onClick={() => setStatsOpen(true)}>
                📊 {t("users.stats_view")}
              </button>
            </div>
            {statsOpen ? (
              <div className="mt-2.5">
                {statsQ.isLoading ? <div className="text-[12px] text-muted-foreground">{tCommon("loading")}</div> : null}
                {!statsQ.isLoading && statsRows.length === 0 ? <div className="text-[12px] text-muted-foreground">{t("users.stats_empty")}</div> : null}
                {statsRows.length ? (
                  <div className="sd-table-wrap" style={{ maxHeight: "50vh", minHeight: 80 }}>
                    <table className="sd-table">
                      <thead>
                        <tr>
                          <th>{t("users.stats_name")}</th>
                          <th>{t("users.col_dept")}</th>
                          <th>{t("users.stats_device")}</th>
                          <th>{t("users.stats_loads")}</th>
                          <th>{t("users.stats_reloads")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {statsRows.map((row, i) => (
                          <tr key={`${row.name}-${i}`}>
                            <td>{row.name}</td>
                            <td>{row.department || "—"}</td>
                            <td>{row.device === "mobile" ? "📱" : "💻"}</td>
                            <td>{row.loads}</td>
                            <td>{row.reloads}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-3.5 border-t border-dashed border-slate-200 pt-3">
            <div className="mb-1 text-[13px] font-bold">📱 {t("users.mobile_title")}</div>
            <div className="mb-2 text-[11px] text-muted-foreground">{t("users.mobile_hint")}</div>
            <button type="button" className="btn-secondary" style={{ fontSize: 13, color: "#0f766e", borderColor: "#5eead4" }} onClick={() => setMobileOpen(true)}>
              📱 {t("users.mobile_view")}
            </button>
            {mobileOpen ? (
              <div className="mt-2.5">
                {mobileRows.length === 0 ? <div className="text-[12px] text-muted-foreground">{t("users.mobile_empty")}</div> : (
                  <div className="sd-table-wrap" style={{ maxHeight: "50vh", minHeight: 80 }}>
                    <table className="sd-table">
                      <thead>
                        <tr>
                          <th>{t("users.mobile_when")}</th>
                          <th>{t("users.stats_name")}</th>
                          <th>{t("users.col_dept")}</th>
                          <th>{t("users.stats_device")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mobileRows.map((row, i) => (
                          <tr key={`${row.when}-${i}`}>
                            <td>{row.when || "—"}</td>
                            <td>{row.name || "—"}</td>
                            <td>{row.department || "—"}</td>
                            <td>{row.ua || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <div className="mt-3.5 border-t border-dashed border-slate-200 pt-3">
            <div className="mb-1 text-[13px] font-bold">🔒 {t("users.office_title")}</div>
            <div className="mb-2 text-[11px] text-muted-foreground">{t("users.office_hint")}</div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 13, color: "#166534", borderColor: "#86efac" }}
                onClick={() => {
                  void (async () => {
                    try {
                      const res = await fetch("https://api.ipify.org?format=json");
                      const ip = String((await res.json()).ip || "");
                      const ips = officeIps.includes(ip) ? officeIps : [...officeIps, ip];
                      await saveNetwork.mutateAsync({ id: "network", body: { officeIPs: ips, updatedAt: new Date().toISOString() } });
                      toast.success(t("users.office_saved", { ip }));
                    } catch {
                      toast.error(tCommon("error"));
                    }
                  })();
                }}
              >
                📍 {t("users.office_set")}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 12, color: "#b91c1c", borderColor: "#fca5a5" }}
                onClick={() => {
                  if (!window.confirm(t("users.office_confirm"))) return;
                  void saveNetwork.mutateAsync({ id: "network", body: { officeIPs: [], updatedAt: new Date().toISOString() } }).then(() => toast.success(t("users.office_cleared"))).catch(() => toast.error(tCommon("error")));
                }}
              >
                🗑 {t("users.office_clear")}
              </button>
              <span className="text-[12px] font-semibold text-slate-700">
                {t("users.office_ips", { ips: officeIps.length ? officeIps.join(", ") : t("users.office_none") })}
              </span>
            </div>
          </div>
        </div>
      ) : null}

      {superAdmin ? (
        <div className="users-pw-bar">
          <div className="text-[13px] font-extrabold text-[#92400e]">🔐 {t("users.seed_title")}</div>
          <div className="my-1.5 text-[12px] leading-relaxed text-[#78350f]">{t("users.seed_hint")}</div>
          <button
            type="button"
            style={{ border: "none", background: "#b45309", color: "#fff", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}
            disabled={seed.isPending}
            onClick={() => {
              if (!window.confirm(t("users.seed_confirm"))) return;
              void seed.mutateAsync({ action: "seedAll", uid: "" }).then(() => toast.success(t("users.reset_ok"))).catch(() => toast.error(tCommon("error")));
            }}
          >
            🔐 {t("users.seed_btn")}
          </button>
        </div>
      ) : null}

      <div className="sd-filter-bar">
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("users.search")} />
      </div>
      <div className="sd-table-wrap">
        <table className="sd-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>{t("users.col_email")}</th>
              <th>{t("users.col_name")}</th>
              <th>{t("users.col_dept")}</th>
              <th>{t("users.col_role")}</th>
              <th>{t("users.col_perms")}</th>
              <th>{t("users.col_login")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id}>
                <td>{index + 1}</td>
                <td>{row.email}</td>
                <td>{row.name}{row.nickname ? ` (${row.nickname})` : ""}</td>
                <td>{row.dept || "—"}</td>
                <td>{row.role || "—"}</td>
                <td>{t("users.pages_caps", { pages: row.pages.length, caps: row.caps.length })}</td>
                <td>{row.lastLogin || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <div className="sd-empty">{t("users.empty")}</div> : null}
      </div>
    </div>
  );
}
