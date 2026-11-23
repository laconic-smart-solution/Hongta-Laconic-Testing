import { useQuery } from "@tanstack/react-query";

import { getPetty } from "@/shared/services/petty.service";

export const pettyKeys = {
  all: ["petty"] as const,
  overview: () => [...pettyKeys.all, "overview"] as const,
};

export function usePetty() {
  return useQuery({
    queryKey: pettyKeys.overview(),
    queryFn: getPetty,
  });
}
