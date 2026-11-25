import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { cn } from "@/util/cn";
import { WORKSPACES, workspaceHref, type WorkspaceId } from "@/constants/workspaces";

interface WorkspaceSwitcherProps {
  activeId?: WorkspaceId;
}

export function WorkspaceSwitcher({ activeId }: WorkspaceSwitcherProps) {
  const { t, i18n } = useTranslation();
  const showZh = i18n.language === "th";

  return (
    <nav className="ml-auto flex shrink-0 gap-1.5 rounded-[14px] bg-background p-[5px]">
      {WORKSPACES.map((workspace) => {
        const isActive = activeId === workspace.id;

        return (
          <NavLink
            key={workspace.id}
            to={workspaceHref(workspace)}
            className={cn(
              "relative z-10 flex items-center gap-2 rounded-[10px] px-4 py-2 text-left transition-all hover:-translate-y-px hover:bg-card hover:shadow-sm",
              isActive && "bg-primary shadow-brand hover:bg-primary-dark hover:translate-y-0",
            )}
          >
            <span className={cn("text-[22px]", isActive ? "grayscale-0" : "grayscale-[0.3]")}>{workspace.icon}</span>
            <span className="flex flex-col leading-tight">
              <b className={cn("text-[13px] font-bold", isActive ? "text-primary-foreground" : "text-foreground")}>
                {t(workspace.titleKey)}{" "}
                {showZh ? (
                  <span className={cn("text-[0.85em] font-medium", isActive ? "text-primary-foreground/90" : "text-muted-foreground")}>
                    {t(workspace.zhKey)}
                  </span>
                ) : null}
              </b>
              <small className={cn("text-[10px]", isActive ? "text-primary-foreground/85" : "text-muted-foreground")}>
                {t(workspace.subtitleKey)}
              </small>
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}
