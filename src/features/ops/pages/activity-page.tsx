import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { downloadTextFile, mapActivity } from "@/features/ops/lib/ops-collections";
import { useOps } from "@/shared/queries/ops.query";
import { useStoreDocs } from "@/shared/queries/store.query";

function dayKey(iso: string) {
  return iso.slice(0, 10);
}

function inRange(iso: string, range: string) {
  if (range === "all" || !iso) return range === "all" || Boolean(iso);
  const day = dayKey(iso);
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  if (range === "today") return day === todayKey;
  if (range === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return day === y.toISOString().slice(0, 10);
  }
  const start = new Date(today);
  if (range === "week") start.setDate(start.getDate() - 6);
  if (range === "month") start.setDate(start.getDate() - 29);
  return day >= start.toISOString().slice(0, 10) && day <= todayKey;
}

function isCreate(action: string) {
  return /create|เพิ่ม|新建|new/i.test(action);
}
function isEdit(action: string) {
  return /update|edit|แก้ไข|编辑/i.test(action);
}

export function ActivityPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const store = useStoreDocs("activityLog");
  const rest = useOps();
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("today");
  const [dept, setDept] = useState("");
  const [user, setUser] = useState("");
  const [action, setAction] = useState("");

  const all = useMemo(() => {
    if (store.data && store.data.length) return store.data.map(mapActivity);
    return (rest.data?.activity ?? []).map((row) => ({
      source: "store" as const,
      id: row.id,
      time: row.time,
      iso: row.time,
      user: row.user,
      nick: row.nick,
      dept: row.dept,
      role: row.role,
      action: row.action,
      target: row.target,
      detail: row.detail,
    }));
  }, [rest.data, store.data]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayRows = all.filter((row) => dayKey(row.iso || row.time) === todayKey);
  const usersToday = new Set(todayRows.map((row) => row.user || row.nick).filter(Boolean)).size;

  const deptOptions = useMemo(() => [...new Set(all.map((row) => row.dept).filter(Boolean))].sort(), [all]);
  const userOptions = useMemo(() => [...new Set(all.map((row) => row.user || row.nick).filter(Boolean))].sort(), [all]);
  const actionOptions = useMemo(() => [...new Set(all.map((row) => row.action).filter(Boolean))].sort(), [all]);

  const rows = useMemo(() => {
    let list = all.filter((row) => inRange(row.iso || row.time, range));
    if (dept) list = list.filter((row) => row.dept === dept);
    if (user) list = list.filter((row) => (row.user || row.nick) === user);
    if (action) list = list.filter((row) => row.action === action);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((row) => `${row.user} ${row.nick} ${row.target} ${row.detail} ${row.action}`.toLowerCase().includes(q));
    return list;
  }, [action, all, dept, query, range, user]);

  if (store.isLoading && rest.isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;

  return (
    <div>
      <PageHead crumb={t("act.crumb")} title={t("act.title")} subtitle={t("act.sub")} />
      <KpiGrid
        items={[
          { key: "u", label: t("act.kpi_users_today"), value: String(usersToday), hint: t("act.kpi_users_unit"), tone: "total" },
          { key: "a", label: t("act.kpi_acts_today"), value: String(todayRows.length), hint: t("act.kpi_acts_unit"), tone: "amount" },
          { key: "c", label: t("act.kpi_create"), value: String(todayRows.filter((row) => isCreate(row.action)).length), hint: t("act.kpi_today"), tone: "done" },
          { key: "e", label: t("act.kpi_edit"), value: String(todayRows.filter((row) => isEdit(row.action)).length), hint: t("act.kpi_today"), tone: "wait" },
        ]}
      />
      <div className="sd-filter-bar">
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("act.search")} />
        <select className={FILTER_SELECT_CLASS} value={range} onChange={(event) => setRange(event.target.value)}>
          <option value="today">{t("act.range_today")}</option>
          <option value="yesterday">{t("act.range_yesterday")}</option>
          <option value="week">{t("act.range_week")}</option>
          <option value="month">{t("act.range_month")}</option>
          <option value="all">{t("act.range_all")}</option>
        </select>
        <select className={FILTER_SELECT_CLASS} value={dept} onChange={(event) => setDept(event.target.value)}>
          <option value="">{t("act.all_dept")}</option>
          {deptOptions.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select className={`${FILTER_SELECT_CLASS} min-w-[180px]`} value={user} onChange={(event) => setUser(event.target.value)}>
          <option value="">{t("act.all_user")}</option>
          {userOptions.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <select className={FILTER_SELECT_CLASS} value={action} onChange={(event) => setAction(event.target.value)}>
          <option value="">{t("act.all_action")}</option>
          {actionOptions.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <button type="button" className="btn-secondary" onClick={() => { setQuery(""); setRange("today"); setDept(""); setUser(""); setAction(""); }}>{t("act.reset")}</button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            const headers = ["#","time","user","nick","dept","role","action","target","detail"];
            const body = rows.map((row, i) => [i + 1, row.time, row.user, row.nick, row.dept, row.role, row.action, row.target, row.detail].map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","));
            downloadTextFile("hongta-activity.csv", [headers.join(","), ...body].join("\n"));
          }}
        >
          📤 {t("act.export")}
        </button>
      </div>
      <div className="sd-table-wrap">
        <table className="sd-table">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>{t("act.col_time")}</th>
              <th>{t("act.col_user")}</th>
              <th>{t("act.col_nick")}</th>
              <th>{t("act.col_dept")}</th>
              <th>{t("act.col_role")}</th>
              <th>{t("act.col_action")}</th>
              <th>{t("act.col_target")}</th>
              <th>{t("act.col_detail")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id}>
                <td>{index + 1}</td>
                <td className="whitespace-nowrap">{row.time || "—"}</td>
                <td>{row.user || "—"}</td>
                <td>{row.nick || "—"}</td>
                <td>{row.dept || "—"}</td>
                <td>{row.role || "—"}</td>
                <td>{row.action || "—"}</td>
                <td>{row.target || "—"}</td>
                <td>{row.detail || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? <div className="sd-empty">{t("act.empty")}</div> : null}
      </div>
    </div>
  );
}
