import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAddSupportTicket, useOps } from "@/shared/queries/ops.query";

export function OpsIssuesPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();
  const addIssue = useAddSupportTicket();
  const [cat, setCat] = useState("");
  const [title, setTitle] = useState("");

  const cats = useMemo(() => [...new Set((data?.opsIssues ?? []).map((item) => item.cat))], [data]);
  const rows = useMemo(() => {
    const list = data?.opsIssues ?? [];
    return cat ? list.filter((item) => item.cat === cat) : list;
  }, [cat, data]);

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <Link to="/assistant" className="mb-2.5 inline-flex rounded-lg border border-border bg-card px-3 py-1.5 text-[13px] font-bold">
        ← {t("as.back")}
      </Link>
      <PageHead crumb={t("oi.crumb")} title={t("oi.title")} subtitle={t("oi.sub")} />
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button type="button" onClick={() => setCat("")} className="rounded-[12px] border border-border bg-card px-3 py-2 text-left">
          <div className="text-[11px] text-muted-foreground">{t("oi.all")}</div>
          <b>{data.opsIssues.length}</b>
        </button>
        {cats.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCat(item === cat ? "" : item)}
            className="rounded-[12px] border border-border bg-card px-3 py-2 text-left"
          >
            <div className="text-[11px] text-muted-foreground">{item}</div>
            <b>{data.opsIssues.filter((row) => row.cat === item).length}</b>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t("oi.write")} className="h-9 max-w-md" />
        <Button
          type="button"
          disabled={!title.trim() || addIssue.isPending}
          onClick={() => {
            void addIssue.mutateAsync(title.trim()).then(() => {
              toast.success(t("oi.saved"));
              setTitle("");
            });
          }}
        >
          {t("oi.send")}
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <div key={row.id} className="rounded-[10px] border border-border bg-card px-3.5 py-2.5 text-[13px]">
            <div className="font-extrabold">{row.title}</div>
            <div className="text-[12px] text-muted-foreground">
              {row.cat} · {row.owner} · {row.status}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
