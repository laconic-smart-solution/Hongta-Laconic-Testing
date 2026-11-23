import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { addKnowledge, addPrice, getOps, type KnowledgeItem, type PriceItem } from "@/shared/services/ops.service";

export const opsKeys = {
  all: ["ops"] as const,
  overview: () => [...opsKeys.all, "overview"] as const,
};

export function useOps() {
  return useQuery({
    queryKey: opsKeys.overview(),
    queryFn: getOps,
  });
}

export function useAddKnowledge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Omit<KnowledgeItem, "id">) => addKnowledge(item),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: opsKeys.overview() });
    },
  });
}

export function useAddPrice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Omit<PriceItem, "id">) => addPrice(item),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: opsKeys.overview() });
    },
  });
}
