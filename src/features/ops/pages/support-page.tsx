import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FILTER_SELECT_CLASS } from "@/constants/filter";
import { useAddSupportTicket, useOps, useUpdateSupportTicket } from "@/shared/queries/ops.query";

export function SupportPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const addTicket = useAddSupportTicket();
  const updateTicket = useUpdateSupportTicket();
  const [filter, setFilter] = useState<"open" | "all">("open");
  const [topic, setTopic] = useState("");

  const rows = useMemo(() => {
    const list = data?.support ?? [];
    return filter === "open" ? list.filter((item) => item.status === "open") : list;
  }, [data, filter]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("sup.crumb")} title={t("sup.title")} subtitle={t("sup.sub")} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder={t("sup.placeholder")} className="h-9 max-w-md" />
        <Button
          type="button"
          disabled={!topic.trim() || addTicket.isPending}
          onClick={() => {
            void addTicket.mutateAsync(topic.trim()).then(() => {
              toast.success(t("sup.sent"));
              setTopic("");
            });
          }}
        >
          {t("sup.send")}
        </Button>
        <select className={FILTER_SELECT_CLASS} value={filter} onChange={(event) => setFilter(event.target.value as "open" | "all")}>
          <option value="open">{t("sup.open")}</option>
          <option value="all">{t("sup.all")}</option>
        </select>
      </div>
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
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  updateTicket
                    .mutateAsync({ id: row.id, title: row.topic, status: "done" })
                    .then(() => toast.success(t("sup.sent")))
                    .catch(() => toast.error(tCommon("error")))
                }
              >
                {t("sup.close")}
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
