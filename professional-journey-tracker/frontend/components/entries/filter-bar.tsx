"use client";

import { X, Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProjects, useCategories, useSkills } from "@/hooks/use-metadata";
import type { EntryFilters } from "@/hooks/use-entries";
import { cn } from "@/lib/utils";

interface FilterBarProps {
  filters: EntryFilters;
  onChange: (filters: EntryFilters) => void;
  sort: "asc" | "desc";
  onSortChange: (sort: "asc" | "desc") => void;
}

export function FilterBar({
  filters,
  onChange,
  sort,
  onSortChange,
}: FilterBarProps) {
  const { data: projects = [] } = useProjects();
  const { data: categories = [] } = useCategories();
  const { data: skills = [] } = useSkills();

  const activeCount = [
    filters.project,
    filters.category,
    filters.skill,
    filters.start_date,
    filters.end_date,
  ].filter(Boolean).length;

  function set(key: keyof EntryFilters, value: string | undefined) {
    onChange({ ...filters, [key]: value || undefined, page: 1 });
  }

  function clearAll() {
    onChange({ page: 1, page_size: filters.page_size });
  }

  return (
    <div className="space-y-3">
      {/* Search + sort controls */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
            aria-hidden="true"
          />
          <Input
            placeholder="Search entries…"
            value={filters.q ?? ""}
            onChange={(e) => set("q", e.target.value)}
            className="pl-8"
            aria-label="Search entries"
          />
        </div>

        {/* Filter menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Open filters"
            className={cn(
              "relative flex h-8 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
              "hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              activeCount > 0 && "border-primary text-primary"
            )}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            Filters
            {activeCount > 0 && (
              <span className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                {activeCount}
              </span>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {/* Sort */}
            <DropdownMenuLabel className="text-xs">Sort by date</DropdownMenuLabel>
            <DropdownMenuItem
              onSelect={() => onSortChange("desc")}
              className={cn(sort === "desc" && "bg-accent")}
            >
              Newest first
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => onSortChange("asc")}
              className={cn(sort === "asc" && "bg-accent")}
            >
              Oldest first
            </DropdownMenuItem>

            {projects.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs">Project</DropdownMenuLabel>
                {projects.slice(0, 10).map((p) => (
                  <DropdownMenuItem
                    key={p.name}
                    onSelect={() =>
                      set("project", filters.project === p.name ? "" : p.name)
                    }
                    className={cn(filters.project === p.name && "bg-accent")}
                  >
                    {p.name}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {p.count}
                    </span>
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {categories.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs">Category</DropdownMenuLabel>
                {categories.slice(0, 10).map((c) => (
                  <DropdownMenuItem
                    key={c.name}
                    onSelect={() =>
                      set("category", filters.category === c.name ? "" : c.name)
                    }
                    className={cn(filters.category === c.name && "bg-accent")}
                  >
                    {c.name}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {c.count}
                    </span>
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {skills.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-xs">Skill</DropdownMenuLabel>
                {skills.slice(0, 10).map((s) => (
                  <DropdownMenuItem
                    key={s.name}
                    onSelect={() =>
                      set("skill", filters.skill === s.name ? "" : s.name)
                    }
                    className={cn(filters.skill === s.name && "bg-accent")}
                  >
                    {s.name}
                    <span className="ml-auto text-xs text-muted-foreground">
                      {s.count}
                    </span>
                  </DropdownMenuItem>
                ))}
              </>
            )}

            {activeCount > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={clearAll}
                  className="text-destructive focus:text-destructive"
                >
                  Clear all filters
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Active filter chips */}
      {activeCount > 0 && (
        <div
          className="flex flex-wrap gap-1.5"
          role="list"
          aria-label="Active filters"
        >
          {filters.project && (
            <ActiveChip
              label={`Project: ${filters.project}`}
              onRemove={() => set("project", "")}
            />
          )}
          {filters.category && (
            <ActiveChip
              label={`Category: ${filters.category}`}
              onRemove={() => set("category", "")}
            />
          )}
          {filters.skill && (
            <ActiveChip
              label={`Skill: ${filters.skill}`}
              onRemove={() => set("skill", "")}
            />
          )}
          {filters.start_date && (
            <ActiveChip
              label={`From: ${filters.start_date}`}
              onRemove={() => set("start_date", "")}
            />
          )}
          {filters.end_date && (
            <ActiveChip
              label={`To: ${filters.end_date}`}
              onRemove={() => set("end_date", "")}
            />
          )}
          {activeCount > 1 && (
            <button
              onClick={clearAll}
              className="text-xs text-muted-foreground hover:text-destructive underline underline-offset-2"
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function ActiveChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span
      role="listitem"
      className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-0.5 text-xs font-medium"
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="ml-0.5 rounded-full hover:text-destructive"
      >
        <X className="h-3 w-3" aria-hidden="true" />
      </button>
    </span>
  );
}
