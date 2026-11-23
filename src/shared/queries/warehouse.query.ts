import { useQuery } from "@tanstack/react-query";

import { getWarehouse } from "@/shared/services/warehouse.service";

export const warehouseKeys = {
  all: ["warehouse"] as const,
  overview: () => [...warehouseKeys.all, "overview"] as const,
};

export function useWarehouse() {
  return useQuery({
    queryKey: warehouseKeys.overview(),
    queryFn: getWarehouse,
  });
}
