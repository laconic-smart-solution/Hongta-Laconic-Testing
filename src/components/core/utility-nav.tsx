import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { cn } from "@/util/cn";
import { UTILITY_LINKS } from "@/constants/workspaces";

export function UtilityNav() {
  const { t, i18n } = useTranslation();
  const showZh = i18n.language === "th";

  return (
    <nav className="flex shrink-0 flex-nowrap items-center gap-1.5">
      {UTILITY_LINKS.map((link) => (
        <NavLink
          key={link.id}
          to={link.path}
          className={({ isActive }) =>
            cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-medium whitespace-nowrap transition-all",
              isActive
                ? "bg-primary text-primary-foreground shadow-brand"
                : "bg-background text-foreground hover:-translate-y-px hover:bg-card hover:shadow-sm",
            )
          }
        >
          <span className="text-lg">{link.icon}</span>
          <span>
            {t(link.titleKey)}
            {showZh ? <small className="ml-1 inline-block text-[0.78em] font-normal opacity-70">{t(link.zhKey)}</small> : null}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}
