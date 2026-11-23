import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { useOps } from "@/shared/queries/ops.query";

export function FollowupsPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const list = data?.followups ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) => `${row.customer} ${row.matter} ${row.owner}`.toLowerCase().includes(q));
  }, [data, query]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("fu.crumb")} title={t("fu.title")} subtitle={t("fu.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button">+ {t("fu.add")}</Button>
        <select className={FILTER_SELECT_CLASS} defaultValue="all">
          <option value="all">{t("fu.all")}</option>
          <option value="mine">{t("fu.mine")}</option>
          <option value="overdue">{t("fu.overdue")}</option>
        </select>
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("fu.search")} className="h-8 max-w-xs" />
      </div>
      <div className="overflow-x-auto rounded-[10px] border border-border bg-card">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-left text-[11px] text-muted-foreground">
              <th className="px-2.5 py-2">#</th>
              <th className="px-2.5 py-2">ลูกค้า/หัวข้อ</th>
              <th className="px-2.5 py-2">ฝ่าย</th>
              <th className="px-2.5 py-2">ผู้ติดตาม</th>
              <th className="px-2.5 py-2">เรื่องที่ติดตาม</th>
              <th className="px-2.5 py-2">วันตามผล</th>
              <th className="px-2.5 py-2">ครบกำหนด</th>
              <th className="px-2.5 py-2">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-2.5 py-2">{index + 1}</td>
                <td className="px-2.5 py-2 font-semibold">{row.customer}</td>
                <td className="px-2.5 py-2">{row.dept}</td>
                <td className="px-2.5 py-2">{row.owner}</td>
                <td className="px-2.5 py-2">{row.matter}</td>
                <td className="px-2.5 py-2">{row.followDate}</td>
                <td className="px-2.5 py-2">{row.dueDate}</td>
                <td className="px-2.5 py-2">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
