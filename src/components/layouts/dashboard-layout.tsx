import { Navigate, Outlet, useLocation } from "react-router-dom";

import { AppHeader } from "@/components/core/app-header";
import { workspaceByPath } from "@/constants/workspaces";
import { BillingChrome } from "@/features/billing/components/billing-chrome";
import { JobModal } from "@/features/jobs/components/job-modal";
import { useSession } from "@/shared/queries/auth.query";

export function DashboardLayout() {
  const location = useLocation();
  const { data: session, isLoading } = useSession();
  const workspace = workspaceByPath(location.pathname);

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

  return (
    <div className="min-h-svh bg-background">
      <AppHeader user={session} workspace={workspace} />
      <main className="px-5 py-3.5">
        {workspace?.id === "billing" ? <BillingChrome /> : null}
        <Outlet />
      </main>
      <JobModal />
    </div>
  );
}
