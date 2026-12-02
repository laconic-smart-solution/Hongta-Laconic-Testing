import { useTranslation } from "react-i18next";
import { Navigate, useNavigate } from "react-router-dom";

import { AuthCard } from "@/components/common/auth-card";
import { Button } from "@/components/ui/button";
import { useLogout, useSession } from "@/shared/queries/auth.query";

export function PendingApprovalPage() {
  const { t } = useTranslation("auth");
  const navigate = useNavigate();
  const { data: session, isLoading } = useSession();
  const logout = useLogout();

  if (isLoading) return null;
  if (!session) return <Navigate to="/login" replace />;
  if (session.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (session.needsProfile) return <Navigate to="/profile" replace />;
  if (!session.pendingApproval) return <Navigate to="/billing/dashboard" replace />;

  return (
    <AuthCard
      className="max-w-[440px]"
      title={t("pending.title")}
      titleZh={t("pending.title_zh")}
      subtitle=""
    >
      <div className="-mt-4 text-[54px] leading-none">⏳</div>
      <p className="mt-3 text-[13px] leading-[1.65] text-muted-foreground">{t("pending.body")}</p>
      <Button
        type="button"
        variant="outline"
        className="mt-6 h-auto w-full rounded-[9px] py-3 text-[14px] font-bold"
        onClick={() => logout.mutate(undefined, { onSettled: () => navigate("/login", { replace: true }) })}
      >
        {t("pending.relogin")}
      </Button>
    </AuthCard>
  );
}
