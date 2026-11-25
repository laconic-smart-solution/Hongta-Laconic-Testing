import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { PageHead } from "@/components/common/page-head";
import { useOps } from "@/shared/queries/ops.query";

export function AssistantPage() {
  const { t } = useTranslation("ops");
  const { t: tCommon } = useTranslation("common");
  const { data, isLoading, isError } = useOps();

  if (isLoading) return <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>;
  if (isError || !data) return <p className="text-sm text-destructive">{tCommon("error")}</p>;

  return (
    <div>
      <PageHead crumb={t("as.crumb")} title={t("as.title")} subtitle={t("as.sub")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.assistant.map((card) => {
          const meta =
            card.id === "kb"
              ? t("as_cards.meta_kb", { count: card.meta || "0" })
              : card.id === "price"
                ? t("as_cards.meta_price", { count: card.meta || "0" })
                : t(`as_cards.${card.id}_meta`);
          return (
            <Link
              key={card.id}
              to={card.href}
              className="flex flex-col gap-1 rounded-[14px] border-[1.5px] border-info/40 bg-card p-[18px] shadow-sm"
            >
              <div className="text-[30px] leading-none">{card.emoji}</div>
              <div className="text-[16px] font-extrabold text-info">{t(`as_cards.${card.id}_title`)}</div>
              <div className="text-[12px] text-muted-foreground">{t(`as_cards.${card.id}_desc`)}</div>
              <div className="mt-1 text-[12px] text-muted-foreground">{meta} →</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
