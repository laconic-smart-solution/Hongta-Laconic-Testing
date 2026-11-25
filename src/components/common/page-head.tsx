import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface PageHeadProps {
  crumb: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
  root?: string;
}

export function PageHead({ crumb, title, subtitle, action, root }: PageHeadProps) {
  const { t } = useTranslation("common");
  const rootLabel = root ?? t("home");
  return (
    <div className="mb-3.5 flex flex-wrap items-start gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-muted-foreground">
          {rootLabel} › <b className="text-foreground">{crumb}</b>
        </div>
        <h2 className="mt-1 text-[20px] leading-tight font-extrabold text-foreground">{title}</h2>
        <p className="mt-0.5 text-[12px] text-muted-foreground">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
