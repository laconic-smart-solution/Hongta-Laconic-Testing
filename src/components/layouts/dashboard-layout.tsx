import { Navigate, Outlet, useLocation } from "react-router-dom";


import { AcctWatermark } from "@/components/common/acct-watermark";
import { FabDock } from "@/components/common/fab-dock";
import { SignNudge } from "@/components/common/sign-nudge";
import { PageErrorBoundary } from "@/components/common/page-error-boundary";
import { AppHeader } from "@/components/core/app-header";
import { workspaceByPath } from "@/constants/workspaces";
import { BillingChrome } from "@/features/billing/components/billing-chrome";
import { DeptViewBar } from "@/features/billing/components/dept-view-bar";
import { HeaderDialogs } from "@/features/ops/components/header-dialogs";
import { JobModal } from "@/features/jobs/components/job-modal";
import { pageKeyFromPath, pageOfTab, useDeptView } from "@/features/billing/lib/dept-view";
import { useSession } from "@/shared/queries/auth.query";

export function DashboardLayout() {
  const location = useLocation();
  const { data: session, isLoading } = useSession();
  const workspace = workspaceByPath(location.pathname);
  const { canSeePage, impersonating } = useDeptView();
  const pageKey = pageKeyFromPath(location.pathname);

  if (isLoading) {
    return <div className="flex min-h-svh items-center justify-center bg-background" />;
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (session.mustChangePassword) {
    return <Navigate to="/change-password" replace />;
  }

  if (session.needsProfile) {
    return <Navigate to="/profile" replace />;
  }

  if (impersonating && pageKey && !canSeePage(pageOfTab(pageKey))) {
    return <Navigate to={canSeePage("dashboard") ? "/billing/dashboard" : "/petty"} replace />;
  }

  return (
    <div className="min-h-svh bg-background">
      <AppHeader user={session} workspace={workspace} />
      <main className="p-5">
        <DeptViewBar />
        {workspace?.id === "billing" ? <BillingChrome /> : null}
        <PageErrorBoundary>
          <Outlet />
        </PageErrorBoundary>
      </main>
      <JobModal />
      <FabDock />
      <AcctWatermark />
      <SignNudge />
      <HeaderDialogs />
    </div>
  );
}
