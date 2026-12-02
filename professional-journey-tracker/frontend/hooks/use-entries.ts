import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import type {
  Entry,
  EntryCreate,
  PaginatedResponse,
} from "@/types";

export interface EntryFilters {
  start_date?: string;
  end_date?: string;
  project?: string;
  category?: string;
  skill?: string;
  q?: string;
  sort?: "asc" | "desc";
  page?: number;
  page_size?: number;
}

function buildQuery(filters: EntryFilters): string {
  const p = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== "") p.set(k, String(v));
  });
  const q = p.toString();
  return q ? `?${q}` : "";
}

export function useEntries(filters: EntryFilters = {}) {
  return useQuery({
    queryKey: ["entries", filters],
    queryFn: () =>
      apiClient.get<PaginatedResponse<Entry>>(`/entries${buildQuery(filters)}`),
  });
}

export function useEntry(id: string) {
  return useQuery({
    queryKey: ["entry", id],
    queryFn: () => apiClient.get<Entry>(`/entries/${id}`),
    enabled: !!id,
  });
}

export function useCreateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EntryCreate) => apiClient.post<Entry>("/entries", data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entries"] }),
  });
}

export function useUpdateEntry(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: EntryCreate) =>
      apiClient.put<Entry>(`/entries/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["entries"] });
      qc.invalidateQueries({ queryKey: ["entry", id] });
    },
  });
}

export function useDeleteEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/entries/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entries"] }),
  });
}
