import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Input } from "@/components/ui/input";
import { useOps } from "@/shared/queries/ops.query";

export function UsersPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.users ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.email} ${row.name} ${row.dept} ${row.role}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("users.crumb")} title={t("users.title")} subtitle={t("users.sub")} />
      <div className="mb-3 rounded-[10px] border border-warning bg-warning/10 p-3.5 text-[13px]">
        <div className="mb-1 font-bold">{t("users.tools")}</div>
        <p className="text-[11px] text-warning-foreground">{t("users.tools_hint")}</p>
      </div>
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("users.search")} className="mb-3 h-8 max-w-xs" />
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">อีเมล</th>
              <th className="px-2.5 py-2">ชื่อ</th>
              <th className="px-2.5 py-2">ฝ่าย</th>
              <th className="px-2.5 py-2">ตำแหน่ง</th>
              <th className="px-2.5 py-2">สิทธิ์</th>
              <th className="px-2.5 py-2">เข้าล่าสุด</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2">{row.email}</td>
                <td className="px-2.5 py-2 font-semibold">{row.name}</td>
                <td className="px-2.5 py-2">{row.dept}</td>
                <td className="px-2.5 py-2">{row.role}</td>
                <td className="px-2.5 py-2">{row.perms}</td>
                <td className="px-2.5 py-2">{row.lastLogin}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
