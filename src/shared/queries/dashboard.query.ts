import { useQuery } from "@tanstack/react-query";

import { getDashboard } from "@/shared/services/dashboard.service";

export const dashboardKeys = {
  all: ["dashboard"] as const,
  overview: () => [...dashboardKeys.all, "overview"] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.overview(),
    queryFn: getDashboard,
  });
}
