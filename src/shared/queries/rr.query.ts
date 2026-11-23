import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getRrCatalog, setProdUnitStatus, type ProdStatus } from "@/shared/services/rr.service";

export const rrKeys = {
  all: ["rr"] as const,
  catalog: () => [...rrKeys.all, "catalog"] as const,
};

export function useRrCatalog() {
  return useQuery({
    queryKey: rrKeys.catalog(),
    queryFn: getRrCatalog,
  });
}

export function useSetProdUnitStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, who }: { id: string; status: ProdStatus; who: string }) =>
      setProdUnitStatus(id, status, who),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rrKeys.catalog() });
    },
  });
}
