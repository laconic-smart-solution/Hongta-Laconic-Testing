import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  approvePetty,
  clearPetty,
  createPetty,
  expressPetty,
  getPetty,
  payPetty,
  postPettyLink,
  rejectPetty,
} from "@/shared/services/petty.service";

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

export function usePettyMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: pettyKeys.all });
  return {
    create: useMutation({ mutationFn: createPetty, onSuccess: invalidate }),
    approve: useMutation({ mutationFn: approvePetty, onSuccess: invalidate }),
    pay: useMutation({
      mutationFn: ({ id, slipUrl }: { id: string; slipUrl: string }) => payPetty(id, slipUrl),
      onSuccess: invalidate,
    }),
    clear: useMutation({
      mutationFn: ({ id, note }: { id: string; note: string }) => clearPetty(id, note),
      onSuccess: invalidate,
    }),
    reject: useMutation({ mutationFn: rejectPetty, onSuccess: invalidate }),
    express: useMutation({
      mutationFn: ({ id, note }: { id: string; note: string }) => expressPetty(id, note),
      onSuccess: invalidate,
    }),
    link: useMutation({ mutationFn: postPettyLink }),
  };
}
