import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/shared/queries/auth.query";
import type { SessionUser } from "@/shared/services/auth.service";

interface UserMenuProps {
  user: SessionUser;
}

export function UserMenu({ user }: UserMenuProps) {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();
  const logout = useLogout();
  const initial = user.displayName.slice(0, 1).toUpperCase();

  async function onLogout() {
    await logout.mutateAsync();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex shrink-0 items-center gap-4">
      <button
        type="button"
        onClick={() => navigate("/support")}
        className="h-10 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 text-[13px] font-bold text-destructive whitespace-nowrap"
      >
        🆘 {t("actions.report")}
        <small className="ml-1 inline-block text-[0.78em] font-normal opacity-70">{t("actions.report_zh")}</small>
      </button>
      <button
        type="button"
        onClick={() => navigate("/ops-issues")}
        className="h-10 rounded-lg border border-info/30 bg-info/10 px-2.5 text-[13px] font-bold text-info whitespace-nowrap"
      >
        🗣 {t("actions.ops")}
        <small className="ml-1 inline-block text-[0.78em] font-normal opacity-70">{t("actions.ops_zh")}</small>
      </button>
      <button
        type="button"
        className="relative size-10 rounded-full bg-background text-lg"
        aria-label="notifications"
      >
        🔔
        <span className="absolute top-1 right-1 min-w-4 rounded-[10px] bg-destructive px-1 py-px text-center text-[9px] font-bold text-destructive-foreground">
          0
        </span>
      </button>
      <div className="flex items-center gap-2">
        <Avatar className="size-8">
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
        <span className="text-[13px] font-medium">{user.displayName}</span>
        <button
          type="button"
          onClick={() => navigate("/signature")}
          className="rounded-lg border border-info/30 bg-info/10 px-2.5 py-1.5 text-[13px] font-semibold text-info whitespace-nowrap"
        >
          ✍ {t("actions.signature")}
          <small className="ml-1 inline-block text-[0.78em] font-normal opacity-70">{t("actions.signature_zh")}</small>
        </button>
        <Button type="button" variant="outline" size="sm" onClick={() => navigate("/change-password")}>
          🔑 {t("actions.password")}
          <small className="ml-1 inline-block text-[0.78em] font-normal opacity-70">{t("actions.password_zh")}</small>
        </Button>
        <button
          type="button"
          className="px-2 py-1 text-xs text-muted-foreground hover:text-destructive"
          onClick={() => void onLogout()}
        >
          {t("actions.logout")}
        </button>
      </div>
    </div>
  );
}
