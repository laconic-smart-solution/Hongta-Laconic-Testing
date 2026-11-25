import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { KpiGrid } from "@/components/common/kpi-grid";
import { PageHead } from "@/components/common/page-head";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePetty, usePettyMutations } from "@/shared/queries/petty.query";
import type { PettyStatus } from "@/shared/services/petty.service";
import { formatBaht } from "@/util/money";

export function PettyPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = usePetty();
  const mutations = usePettyMutations();
  const [open, setOpen] = useState(false);
  const [deptCode, setDeptCode] = useState("ACC");
  const [amount, setAmount] = useState("");
  const [purpose, setPurpose] = useState("");

  const STATUS_LABEL: Record<PettyStatus, string> = {
    pending: t("petty.status_pending"),
    approved: t("petty.status_approved"),
    paid: t("petty.status_paid"),
    cleared: t("petty.status_cleared"),
  };

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  const kpis = (Object.keys(STATUS_LABEL) as PettyStatus[]).map((status) => ({
    key: status,
    label: STATUS_LABEL[status],
    value: String(data.requests.filter((item) => item.status === status).length),
  }));

  return (
    <div>
      <PageHead crumb={t("petty.crumb")} title={t("petty.title")} subtitle={t("petty.sub")} />
      <KpiGrid items={kpis} />
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" onClick={() => setOpen((value) => !value)}>+ {t("petty.add")}</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            mutations.link
              .mutateAsync({ action: "ping", source: "web" })
              .then((payload) => toast.message(JSON.stringify(payload)))
              .catch(() => toast.error(tCommon("error")))
          }
        >
          {t("petty.link")}
        </Button>
      </div>
      {open ? (
        <form
          className="mb-3 grid gap-2 rounded-[10px] border border-border bg-card p-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            void mutations.create
              .mutateAsync({ deptCode, amount: Number(amount) || 0, purpose })
              .then(() => {
                toast.success(tCommon("saved"));
                setPurpose("");
                setAmount("");
                setOpen(false);
              })
              .catch(() => toast.error(tCommon("error")));
          }}
        >
          <Input value={deptCode} onChange={(event) => setDeptCode(event.target.value)} placeholder={t("petty.ph_dept")} required />
          <Input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={t("petty.ph_amount")} required />
          <Input value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder={t("petty.ph_purpose")} required />
          <Button type="submit" size="sm" disabled={mutations.create.isPending}>{tCommon("save")}</Button>
        </form>
      ) : null}
      <div className="flex flex-col gap-2">
        {data.requests.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-4 py-3 text-[13px]">
            <span className="font-extrabold text-primary">{item.no}</span>
            <span>{item.title}</span>
            <span className="text-muted-foreground">{item.requester}</span>
            <span className="font-semibold">{formatBaht(item.amount)}</span>
            <span className="text-[11px]">{STATUS_LABEL[item.status]}</span>
            <span className="text-muted-foreground">{item.date}</span>
            <div className="flex flex-wrap gap-1">
              {item.status === "pending" ? (
                <>
                  <Button type="button" size="sm" onClick={() => mutations.approve.mutateAsync(item.id).catch(() => toast.error(tCommon("error")))}>{t("petty.approve")}</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => mutations.reject.mutateAsync(item.id).catch(() => toast.error(tCommon("error")))}>{t("petty.reject")}</Button>
                </>
              ) : null}
              {item.status === "approved" ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const slipUrl = window.prompt(t("petty.slip_prompt"));
                      if (!slipUrl) return;
                      void mutations.pay.mutateAsync({ id: item.id, slipUrl }).catch(() => toast.error(tCommon("error")));
                    }}
                  >
                    {t("petty.pay")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const note = window.prompt(t("petty.express_prompt")) || "express";
                      void mutations.express.mutateAsync({ id: item.id, note }).catch(() => toast.error(tCommon("error")));
                    }}
                  >
                    {t("petty.express")}
                  </Button>
                </>
              ) : null}
              {item.status === "paid" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const note = window.prompt(t("petty.clear_prompt")) || "cleared";
                    void mutations.clear.mutateAsync({ id: item.id, note }).catch(() => toast.error(tCommon("error")));
                  }}
                >
                  {t("petty.clear")}
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
