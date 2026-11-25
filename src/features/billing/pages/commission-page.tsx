import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { PageHead } from "@/components/common/page-head";
import { JobDocLink } from "@/features/jobs/components/job-doc-link";
import { useCommission } from "@/shared/queries/commission.query";
import type { CommissionState } from "@/shared/services/job.service";
import { cn } from "@/util/cn";
import { downloadCsv, jobsToCsvRows } from "@/util/csv";
import { formatBaht } from "@/util/money";

const SELECT_CLASS = "h-8 rounded-md border border-input bg-card px-2 text-[12px]";

export function CommissionPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useCommission();
  const [state, setState] = useState<CommissionState | "">("");
  const [owner, setOwner] = useState("");

  const jobs = useMemo(() => {
    if (!data) return [];
    let list = data.jobs;
    if (state) list = list.filter((job) => job.commissionState === state);
    if (owner) list = list.filter((job) => job.owner === owner);
    return list;
  }, [data, owner, state]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("commission.crumb")} title={t("commission.title")} subtitle={t("commission.sub")} />
      <div className="mb-3.5 flex flex-wrap items-center gap-2">
        <select className={SELECT_CLASS} value={owner} onChange={(event) => setOwner(event.target.value)}>
          <option value="">{t("chrome.owner")}</option>
          <option value="Nack">Nack</option>
          <option value="Paul">Paul</option>
          <option value="Oh">Oh</option>
        </select>
        <select className={SELECT_CLASS} value={state} onChange={(event) => setState(event.target.value as CommissionState | "")}>
          <option value="">{t("commission.all")}</option>
          {data.chips.map((chip) => (
            <option key={chip.state} value={chip.state}>
              {t(`commission.chip_${chip.state}`)}
            </option>
          ))}
        </select>
        <Button type="button" variant="outline" size="sm" onClick={() => downloadCsv("hongta-commission.csv", jobsToCsvRows(jobs))}>
          📤 {t("outstanding.export")}
        </Button>
      </div>
      <div className="mb-3.5 flex flex-wrap gap-2.5">
        {data.chips.map((chip) => (
          <button
            key={chip.state}
            type="button"
            onClick={() => setState(chip.state === state ? "" : chip.state)}
            className={cn(
              "rounded-[12px] border px-3 py-2 text-left",
              state === chip.state ? "border-primary bg-primary/5" : "border-border bg-card",
            )}
          >
            <div className="text-[11px] text-muted-foreground">{t(`commission.chip_${chip.state}`)}</div>
            <div className="text-[20px] font-black">{chip.count}</div>
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2">
        {jobs.map((job) => (
          <div key={job.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-border bg-card px-3.5 py-2.5 text-[13px]">
            <JobDocLink jobId={job.id} className="text-primary">{job.soNo || job.qtNo}</JobDocLink>
            <span>{job.customerName}</span>
            <span className="text-muted-foreground">{job.owner}</span>
            <span className="font-semibold">{formatBaht(job.amount)}</span>
            <span className="text-[11px]">
              {job.commissionState ? t(`commission.chip_${job.commissionState}`) : "—"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
