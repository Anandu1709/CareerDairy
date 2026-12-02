import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { AppraisalSummary, DashboardData } from "@/types";

export function useDashboard() {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiClient.get<DashboardData>("/dashboard"),
    staleTime: 60_000,
  });
}

export function useAppraisalSummary(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ["appraisal", startDate, endDate],
    queryFn: () =>
      apiClient.get<AppraisalSummary>(
        `/appraisal/summary?start_date=${startDate}&end_date=${endDate}`
      ),
    enabled: !!startDate && !!endDate,
  });
}
