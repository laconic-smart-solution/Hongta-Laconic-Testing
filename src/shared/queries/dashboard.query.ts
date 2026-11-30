import { useQuery } from "@tanstack/react-query";

import { getDashboard } from "@/shared/services/dashboard.service";
import { useUiStore } from "@/shared/stores/ui-store";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  overview: (year: string, month: string, owner: string, viewDept = "") => [...dashboardKeys.all, "overview", year, month, owner, viewDept] as const,
};

/** Testing's department cards follow the dashboard year / month / owner filters (not doctype). */
export function useDashboard() {
  const year = useUiStore((state) => state.billingFilter.year);
  const month = useUiStore((state) => state.billingFilter.month);
  const owner = useUiStore((state) => state.billingFilter.owner);
  const viewDept = useUiStore((state) => state.viewDept);
  return useQuery({
    queryKey: dashboardKeys.overview(year, month, owner, viewDept),
    queryFn: () => getDashboard({ year, month, owner }, viewDept),
    placeholderData: (previous) => previous,
  });
}
