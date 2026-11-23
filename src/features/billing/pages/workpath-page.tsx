import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { JobWideTable } from "@/features/billing/components/job-wide-table";
import { PageHead } from "@/components/common/page-head";
import { useWorkpath } from "@/shared/queries/workpath.query";
import { cn } from "@/util/cn";
import { downloadCsv, jobsToCsvRows } from "@/util/csv";
import { formatBaht } from "@/util/money";

const SELECT_CLASS = "h-8 rounded-md border border-input bg-card px-2 text-[12px]";

export function WorkpathPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useWorkpath();
  const [dept, setDept] = useState("all");
  const [owner, setOwner] = useState("");
  const [stepKey, setStepKey] = useState<string>();
  const [query, setQuery] = useState("");

  const jobs = useMemo(() => {
    if (!data) return [];
    const step = data.steps.find((item) => item.key === stepKey);
    let list = step ? data.jobs.filter((job) => step.jobIds.includes(job.id)) : data.jobs.filter((job) => !job.closeStatus);
    if (dept === "sales") list = list.filter((job) => job.dept.includes("ขาย"));
    if (dept === "production") list = list.filter((job) => job.dept.includes("ผลิต"));
    if (dept === "accounting") list = list.filter((job) => job.dept.includes("บัญชี"));
    if (owner) list = list.filter((job) => job.owner === owner);
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((job) =>
        [job.qtNo, job.soNo, job.customerName, job.owner, job.description].join(" ").toLowerCase().includes(q),
      );
    }
    return list;
  }, [data, dept, owner, query, stepKey]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead
        crumb={t("workpath.crumb")}
        title={t("workpath.title")}
        subtitle={t("workpath.sub")}
        action={
          <Button type="button" className="bg-success text-success-foreground hover:bg-success/90" onClick={() => downloadCsv("hongta-workpath.csv", jobsToCsvRows(jobs))}>
            ⬇ {t("workpath.export")}
          </Button>
        }
      />
      <div className="mb-3.5 flex flex-wrap items-end gap-2.5 rounded-[14px] border border-border bg-card p-3">
        <label className="flex min-w-[230px] flex-1 flex-col gap-1 text-[10.5px] font-semibold text-muted-foreground">
          {t("workpath.search")}
          <Input value={query} onChange={(event) => setQuery(event.target.value)} className="h-8" />
        </label>
        <label className="flex flex-col gap-1 text-[10.5px] font-semibold text-muted-foreground">
          {t("workpath.owner")}
          <select className={SELECT_CLASS} value={owner} onChange={(event) => setOwner(event.target.value)}>
            <option value="">{t("chrome.owner")}</option>
            <option value="Nack">Nack</option>
            <option value="Paul">Paul</option>
            <option value="Oh">Oh</option>
          </select>
        </label>
        <Button type="button" variant="outline" size="sm" onClick={() => { setQuery(""); setStepKey(undefined); setDept("all"); setOwner(""); }}>
          {t("outstanding.reset")}
        </Button>
      </div>
      <div className="mb-3.5 flex flex-wrap gap-2">
        {data.depts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDept(item.id)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[12px] font-semibold",
              dept === item.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
            )}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="mb-4 overflow-x-auto pb-2">
        <div className="flex min-w-min items-stretch">
          {data.steps.map((step, index) => (
            <div key={step.key} className="flex items-stretch">
              {index > 0 ? <div className="self-center px-1.5 text-lg text-muted-foreground">→</div> : null}
              <button
                type="button"
                onClick={() => setStepKey(step.key === stepKey ? undefined : step.key)}
                className={cn(
                  "w-[154px] rounded-[14px] border-[1.5px] bg-card px-3 py-2.5 text-left",
                  stepKey === step.key ? "border-primary" : "border-border",
                )}
              >
                <div className="text-[12px] font-extrabold">{step.title}</div>
                <div className="text-[11px] text-muted-foreground">{step.zh}</div>
                <div className="mt-2 text-[22px] leading-none font-black">{step.count}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">{formatBaht(step.amount)}</div>
              </button>
            </div>
          ))}
        </div>
      </div>
      <JobWideTable jobs={jobs} emptyLabel={t("dashboard.empty")} />
      <div className="mt-4 flex flex-wrap gap-2.5">
        <div className="min-w-[118px] flex-1 rounded-[12px] border border-border bg-card px-3.5 py-2.5">
          <b className="text-[22px]">{jobs.length}</b>
          <div className="text-[11px] text-muted-foreground">{t("workpath.shown")}</div>
        </div>
        <div className="min-w-[118px] flex-1 rounded-[12px] border border-border bg-card px-3.5 py-2.5">
          <b className="text-[22px]">{formatBaht(jobs.reduce((sum, job) => sum + job.amount, 0))}</b>
          <div className="text-[11px] text-muted-foreground">{t("workpath.amount")}</div>
        </div>
      </div>
    </div>
  );
}
