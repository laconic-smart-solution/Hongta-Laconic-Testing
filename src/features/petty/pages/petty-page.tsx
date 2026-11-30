import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { PageHead } from "@/components/common/page-head";
import { usePetty } from "@/shared/queries/petty.query";

function money(n: number) {
  return `฿${(Number(n) || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type PettyTab = "mine" | "approve" | "pay" | "clear" | "batch" | "all" | "ledger" | "setup";

export function PettyPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = usePetty();
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<PettyTab>("mine");

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  const requests = data.requests ?? [];
  const nPending = requests.filter((item) => item.status === "pending").length;
  const nApproved = requests.filter((item) => item.status === "approved").length;
  const nPaid = requests.filter((item) => item.status === "paid").length;
  const nCleared = requests.filter((item) => item.status === "cleared").length;
  const waitApproveAmt = requests.filter((item) => item.status === "pending").reduce((s, item) => s + (item.amount || 0), 0);
  const waitPayAmt = requests.filter((item) => item.status === "approved").reduce((s, item) => s + (item.amount || 0), 0);
  const waitClearAmt = requests.filter((item) => item.status === "paid").reduce((s, item) => s + (item.amount || 0), 0);

  const tabs: Array<{ key: PettyTab; label: string; count: number | null }> = [
    { key: "mine", label: t("petty.tab_mine"), count: requests.length },
    { key: "approve", label: t("petty.tab_approve"), count: nPending },
    { key: "pay", label: t("petty.tab_pay"), count: nApproved },
    { key: "clear", label: t("petty.tab_clear"), count: nPaid },
    { key: "batch", label: t("petty.tab_batch"), count: nCleared },
    { key: "all", label: t("petty.tab_all"), count: null },
    { key: "ledger", label: t("petty.tab_ledger"), count: null },
    { key: "setup", label: t("petty.tab_setup"), count: null },
  ];

  const rows = requests.filter((item) => {
    if (tab === "approve") return item.status === "pending";
    if (tab === "pay") return item.status === "approved";
    if (tab === "clear") return item.status === "paid";
    if (tab === "batch") return item.status === "cleared";
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${item.no} ${item.title} ${item.requester}`.toLowerCase().includes(q);
  }).filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${item.no} ${item.title} ${item.requester}`.toLowerCase().includes(q);
  });

  const unavailable = () => toast.info(t("write_unavailable"));

  return (
    <div>
      <PageHead crumb={t("petty.crumb")} title={t("petty.title")} subtitle="" />
      <div className="pc-bal">
        <div className="pc-tiles">
          <div className="pc-tile main">
            <span className="k"><i className="pc-dot free" />{t("petty.bal_free")}</span>
            <span className="v">{money(0)}</span>
            <span className="s">{t("petty.bal_no_limit")}</span>
          </div>
          <div className="pc-tile">
            <span className="k"><i className="pc-dot wh" />{t("petty.bal_approve")}</span>
            <span className="v">{money(waitApproveAmt)}</span>
          </div>
          <div className="pc-tile">
            <span className="k"><i className="pc-dot wp" />{t("petty.bal_pay")}</span>
            <span className="v">{money(waitPayAmt)}</span>
          </div>
          <div className="pc-tile">
            <span className="k"><i className="pc-dot paid" />{t("petty.bal_clear")}</span>
            <span className="v">{money(waitClearAmt)}</span>
            {nPaid ? <span className="s">{t("petty.bal_unclear", { n: nPaid })}</span> : null}
          </div>
        </div>
        <div className="pc-sub">{t("petty.bal_note")}</div>
      </div>
      <div className="pc-toolbar">
        <button type="button" className="btn-primary" onClick={unavailable}>➕ {t("petty.add")}</button>
        <button type="button" className="btn-secondary" onClick={unavailable}>🏦 {t("petty.income")}</button>
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("petty.search")} />
      </div>
      <div className="pc-pills">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            className="pc-pill"
            aria-pressed={tab === item.key}
            onClick={() => setTab(item.key)}
          >
            {item.label}
            {item.count != null ? <b>{item.count}</b> : null}
          </button>
        ))}
      </div>
      <div className="pc-rules"><span>{t(`petty.rule_${tab}`)}</span></div>
      {tab === "ledger" || tab === "setup" ? (
        <div className="pc-empty">{t(`petty.empty_${tab}`)}</div>
      ) : rows.length === 0 ? (
        <div className="pc-empty">{t(tab === "mine" ? "petty.empty" : "petty.empty_tab")}</div>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-card px-4 py-3 text-[13px]">
              <span className="font-extrabold text-primary">{item.no}</span>
              <span>{item.title}</span>
              <span className="text-muted-foreground">{item.requester}</span>
              <span className="font-semibold">{money(item.amount)}</span>
              <span className="text-[11px]">{t(`petty.status_${item.status}`)}</span>
              <span className="text-muted-foreground">{item.date}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
