import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { NEW_JOB_ID } from "@/features/jobs/job-form-map";
import { deleteJob, getJob, listJobs, saveJob } from "@/shared/services/job.service";
import { useUiStore } from "@/shared/stores/ui-store";
import { filterJobs } from "@/util/filter-jobs";

export const jobKeys = {
  all: ["jobs"] as const,
  list: () => [...jobKeys.all, "list"] as const,
  detail: (id: string) => [...jobKeys.all, "detail", id] as const,
};

export function useJobs() {
  return useQuery({
    queryKey: jobKeys.list(),
    queryFn: listJobs,
  });
}

export function useFilteredJobs() {
  const query = useJobs();
  const filter = useUiStore((state) => state.billingFilter);
  const data = useMemo(() => filterJobs(query.data, filter), [filter, query.data]);
  return { ...query, data, all: query.data };
}

export function useJob(id: string | null) {
  return useQuery({
    queryKey: jobKeys.detail(id ?? ""),
    queryFn: () => getJob(id ?? ""),
    enabled: Boolean(id) && id !== NEW_JOB_ID,
  });
}

export function useSaveJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveJob,
    onSuccess: (job) => {
      queryClient.setQueryData(jobKeys.detail(job.id), job);
      void queryClient.invalidateQueries({ queryKey: jobKeys.list() });
    },
  });
}

export function useDeleteJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteJob,
    onSuccess: (_ok, id) => {
      queryClient.removeQueries({ queryKey: jobKeys.detail(id) });
      void queryClient.invalidateQueries({ queryKey: jobKeys.list() });
    },
  });
}
