import { useQuery } from "@tanstack/react-query";

import { bindViewData, loadViewData } from "@/shared/services/view-data.service";

export function useViewData() {
  return useQuery({
    queryKey: ["views", "legacy-data"],
    queryFn: loadViewData,
    select: (data) => {
      bindViewData(data);
      return data;
    },
  });
}
