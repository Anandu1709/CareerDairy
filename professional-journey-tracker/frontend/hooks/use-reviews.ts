import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type { PaginatedResponse, Review } from "@/types";

export interface ReviewFilters {
  review_type?: "weekly" | "monthly";
  start_date?: string;
  end_date?: string;
  page?: number;
  page_size?: number;
}

export function useReviews(filters: ReviewFilters = {}) {
  const p = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined) p.set(k, String(v));
  });
  const qs = p.toString() ? `?${p}` : "";

  return useQuery({
    queryKey: ["reviews", filters],
    queryFn: () => apiClient.get<PaginatedResponse<Review>>(`/reviews${qs}`),
  });
}

export function useCreateReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Omit<Review, "id" | "created_at" | "updated_at">) =>
      apiClient.post<Review>("/reviews", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateReview(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<Review>) =>
      apiClient.put<Review>(`/reviews/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}
