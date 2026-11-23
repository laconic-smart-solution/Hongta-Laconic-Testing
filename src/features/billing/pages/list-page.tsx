import { useTranslation } from "react-i18next";

import { JobWideTable } from "@/features/billing/components/job-wide-table";
import { useFilteredJobs } from "@/shared/queries/job.query";

export function ListPage() {
  const { t } = useTranslation("billing");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useFilteredJobs();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <p className="mb-2.5 text-[12px] text-muted-foreground">{t("list.hint")}</p>
      <JobWideTable jobs={data} emptyLabel={t("dashboard.empty")} />
      <p className="mt-2.5 text-[12px] text-muted-foreground">
        {t("list.footer", { count: data.length })}
      </p>
    </div>
  );
}
