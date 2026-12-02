import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

interface NameCount {
  name: string;
  count: number;
}

export function useProjects() {
  return useQuery({
    queryKey: ["projects"],
    queryFn: () => apiClient.get<NameCount[]>("/projects"),
    staleTime: 120_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => apiClient.get<NameCount[]>("/categories"),
    staleTime: 120_000,
  });
}

export function useSkills() {
  return useQuery({
    queryKey: ["skills"],
    queryFn: () => apiClient.get<NameCount[]>("/skills"),
    staleTime: 120_000,
  });
}
