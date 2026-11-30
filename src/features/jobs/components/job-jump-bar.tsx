import { useTranslation } from "react-i18next";

const JUMPS = [
  { id: "sec-qt", kind: "qt", label: "QT" },
  { id: "sec-so", kind: "so", label: "SO" },
  { id: "sec-ai", kind: "ai", label: "AI" },
  { id: "sec-iv", kind: "iv", label: "IV" },
  { id: "sec-bi", kind: "bi", label: "BI" },
  { id: "sec-re", kind: "re", label: "RE" },
  { id: "sec-prod", kind: "qc", labelKey: "jump_qc" as const, prefix: "🔍 " },
  { id: "sec-info", kind: "extra", labelKey: "jump_extra" as const, prefix: "🧩 " },
] as const;

const JUMP_SELECT = [
  { value: "qtNo", labelKey: "qt_no" as const },
  { value: "qtGross", labelKey: "quote_amount" as const },
  { value: "qt-items-wrap", labelKey: "jump_qt_items" as const },
  { value: "price-breakdown-wrap", labelKey: "jump_price" as const },
  { value: "poNo", labelKey: "po_no" as const },
  { value: "orderType", labelKey: "order_type" as const },
  { value: "sec-install", labelKey: "jump_install" as const },
  { value: "soNo", labelKey: "so_no" as const },
  { value: "sec-info", labelKey: "jump_variations" as const },
  { value: "customerName", labelKey: "customer" as const },
  { value: "mapsUrl", labelKey: "jump_maps" as const },
  { value: "owner", labelKey: "owner" as const },
  { value: "designUrl", labelKey: "jump_design" as const },
  { value: "sec-prod", labelKey: "jump_qc" as const },
  { value: "sec-rush", labelKey: "jump_rush" as const },
  { value: "sec-installer", labelKey: "jump_installer" as const },
  { value: "sec-qt-approve", labelKey: "jump_qt_approve" as const },
  { value: "sec-files", labelKey: "jump_files" as const },
  { value: "sec-iv", labelKey: "sec_iv" as const },
  { value: "sec-bi", labelKey: "sec_bi" as const },
  { value: "sec-re", labelKey: "sec_re" as const },
] as const;

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function JobJumpBar() {
  const { t } = useTranslation("billing");

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-[11px] font-bold text-muted-foreground">⤳ {t("job.form.jump_to")}</span>
      {JUMPS.map((jump) => (
        <button
          key={jump.id}
          type="button"
          data-kind={jump.kind}
          className="jd-jump rounded-[7px] border px-3 py-1 text-[12px] font-bold"
          onClick={() => scrollToSection(jump.id)}
        >
          {"label" in jump ? jump.label : `${jump.prefix}${t(`job.form.${jump.labelKey}`)}`}
        </button>
      ))}
      <select
        className="jd-jump max-w-[200px] rounded-[7px] border-[1.5px] border-[#94a3b8] bg-[#f8fafc] px-2.5 py-1 text-[12px] font-bold text-[#334155]"
        defaultValue=""
        onChange={(event) => {
          const value = event.target.value;
          if (value) scrollToSection(value);
          event.target.value = "";
        }}
      >
        <option value="">⤳ {t("job.form.jump_other")}</option>
        {JUMP_SELECT.map((item) => (
          <option key={item.value} value={item.value}>
            {t(`job.form.${item.labelKey}`)}
          </option>
        ))}
      </select>
    </div>
  );
}
