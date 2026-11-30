import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { mapTicket } from "@/features/ops/lib/ops-collections";
import { useOps, useUpdateSupportTicket } from "@/shared/queries/ops.query";
import { useStoreDocs, useStoreSave } from "@/shared/queries/store.query";

export function SupportPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const store = useStoreDocs("supportTickets");
  const rest = useOps();
  const save = useStoreSave("supportTickets");
  const updateRest = useUpdateSupportTicket();
  const [filter, setFilter] = useState<"open" | "all">("open");

  const all = useMemo(() => {
    const fromStore = (store.data ?? []).map(mapTicket).filter((row) => row.kind !== "ops");
    if (fromStore.length) return fromStore;
    return (rest.data?.support ?? []).map((row) => ({
      source: "rest" as const,
      id: row.id,
      from: row.from,
      topic: row.topic,
      body: row.topic,
      status: row.status,
      when: row.when,
      kind: "",
      reply: "",
    }));
  }, [rest.data, store.data]);

  const rows = useMemo(() => (filter === "open" ? all.filter((row) => row.status === "open") : all), [all, filter]);

  if (store.isLoading && rest.isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;

  return (
    <div>
      <PageHead crumb={t("sup.crumb")} title={t("sup.title")} subtitle={t("sup.sub")} />
      <div className="sd-filter-bar">
        <label className="self-center text-[13px] text-muted-foreground">{t("sup.show")}:</label>
        <select className={FILTER_SELECT_CLASS} value={filter} onChange={(event) => setFilter(event.target.value as "open" | "all")}>
          <option value="open">{t("sup.open")}</option>
          <option value="all">{t("sup.all")}</option>
        </select>
      </div>
      {rows.length === 0 ? <div className="sd-empty">{t("sup.empty")}</div> : (
        <div className="flex flex-col gap-2">
          {rows.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3.5 py-2.5 text-[13px]">
              <div>
                <div className="font-extrabold">{row.topic}</div>
                <div className="text-[12px] text-muted-foreground">
                  {row.from} · {row.when} · {row.status === "open" ? t("sup.open") : t("sup.done")}
                </div>
              </div>
              {row.status === "open" ? (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    const done = () => toast.success(t("sup.close"));
                    const fail = () => toast.error(tCommon("error"));
                    if (store.data?.length) {
                      void save.mutateAsync({ id: row.id, body: { status: "resolved" } }).then(done).catch(fail);
                    } else {
                      void updateRest.mutateAsync({ id: row.id, title: row.topic, status: "done" }).then(done).catch(fail);
                    }
                  }}
                >
                  {t("sup.close")}
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
