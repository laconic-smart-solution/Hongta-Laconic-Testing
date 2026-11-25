import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import { PbStatusChip } from "@/features/rr/components/pb-status-chip";
import { useRrCatalog, useSetProdUnitStatus } from "@/shared/queries/rr.query";
import type { ProdStatus } from "@/shared/services/rr.service";
import { downloadCsv } from "@/util/csv";

export function ProdboardPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useRrCatalog();
  const setUnit = useSetProdUnitStatus();
  const [status, setStatus] = useState<ProdStatus | "todo-open" | "all">("todo-open");
  const [dept, setDept] = useState("");
  const [query, setQuery] = useState("");

  const units = useMemo(() => {
    if (!data) return [];
    let list = data.units;
    if (status === "todo-open") list = list.filter((unit) => unit.status !== "done");
    else if (status !== "all") list = list.filter((unit) => unit.status === status);
    if (dept) list = list.filter((unit) => unit.dept === dept);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((unit) => `${unit.doc} ${unit.customer} ${unit.step} ${unit.desc}`.toLowerCase().includes(q));
    return list;
  }, [data, dept, query, status]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  const nTodo = data.units.filter((unit) => unit.status === "todo").length;
  const nDoing = data.units.filter((unit) => unit.status === "doing").length;
  const nDone = data.units.filter((unit) => unit.status === "done").length;

  return (
    <div>
      <PageHead crumb={t("prodboard.crumb")} title={t("prodboard.title")} subtitle={t("prodboard.sub")} />
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("prodboard.search")} className="mb-3 h-9 max-w-lg" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <PbStatusChip active={status === "todo-open"} onClick={() => setStatus("todo-open")} label={`🕐 ${t("prodboard.open")} ${nTodo + nDoing}`} />
        <PbStatusChip active={status === "doing"} onClick={() => setStatus("doing")} label={`🔧 ${t("prodboard.doing")} ${nDoing}`} />
        <PbStatusChip active={status === "done"} onClick={() => setStatus("done")} label={`✅ ${t("prodboard.done")} ${nDone}`} />
        <PbStatusChip active={status === "all"} onClick={() => setStatus("all")} label={`📋 ${t("prodboard.all")} ${data.units.length}`} />
        <select className={FILTER_SELECT_CLASS} value={dept} onChange={(event) => setDept(event.target.value)}>
          <option value="">{t("prodboard.all_dept")}</option>
          {[...new Set((data.units ?? []).map((unit) => unit.dept))].map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-success text-success"
          onClick={() =>
            downloadCsv(
              "hongta-prodboard.csv",
              units.map((unit) => ({
                doc: unit.doc,
                customer: unit.customer,
                step: unit.step,
                dept: unit.dept,
                status: unit.status,
                who: unit.who,
              })),
            )
          }
        >
          📥 {t("prodboard.export")}
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {units.map((unit) => (
          <div
            key={unit.id}
            data-status={unit.status}
            className="pb-unit flex flex-wrap items-center gap-3 rounded-[10px] border-[1.5px] border-[var(--pb-bd)] border-l-[5px] border-l-info bg-[var(--pb-bg)] px-3.5 py-2.5"
          >
            <div className="min-w-[118px]">
              <span className="rounded-md bg-info/10 px-2 py-0.5 text-[11px] font-extrabold text-info">{unit.step}</span>
              <div className="mt-1 text-[10px] text-info">{unit.dept}</div>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px]">
                <JobDocLink jobId={unit.jobId}>{unit.doc}</JobDocLink>{" "}
                <span className="text-muted-foreground">{unit.customer}</span>
              </div>
              <div className="text-[12px]">{unit.desc}</div>
            </div>
            <div className="text-[12px] text-muted-foreground">{unit.who || t("prodboard.no_who")}</div>
            <button
              type="button"
              disabled={setUnit.isPending}
              className="rounded-md border border-info bg-info/10 px-3 py-1 text-[12px] font-bold text-info"
              onClick={() => {
                const next = unit.status === "todo" ? "doing" : unit.status === "doing" ? "done" : "todo";
                void setUnit.mutateAsync({ id: unit.id, status: next, who: "Demo" });
              }}
            >
              {unit.status === "todo" ? `▶️ ${t("prodboard.start")}` : unit.status === "doing" ? `⏹ ${t("prodboard.finish")}` : `↺ ${t("prodboard.undo")}`}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
