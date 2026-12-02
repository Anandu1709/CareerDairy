"use client";

import { useState, useMemo, useEffect } from "react";
import { useEntries, type EntryFilters } from "@/hooks/use-entries";
import { FilterBar } from "@/components/entries/filter-bar";
import { EntryCard } from "@/components/entries/entry-card";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { ScrollText } from "lucide-react";
import { formatMonthYear } from "@/lib/format";
import type { Entry } from "@/types";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 50;

export function TimelineContent() {
  const router = useRouter();
  const [filters, setFilters] = useState<EntryFilters>({
    page: 1,
    page_size: PAGE_SIZE,
  });
  const [sort, setSort] = useState<"asc" | "desc">("desc");

  // Debounce the q (search) param so we don't fire on every keystroke
  const [debouncedQ, setDebouncedQ] = useState(filters.q);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q), 350);
    return () => clearTimeout(t);
  }, [filters.q]);

  const activeFilters: EntryFilters = {
    ...filters,
    q: debouncedQ,
    sort,
  };

  const { data, isLoading, isError, refetch } = useEntries(activeFilters);

  const items = data?.items;

  // Group entries by YYYY-MM
  const grouped = useMemo(() => {
    if (!items) return [];
    const map = new Map<string, Entry[]>();
    for (const entry of items) {
      const key = entry.start_date.slice(0, 7); // YYYY-MM
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(entry);
    }
    const result = Array.from(map.entries()).map(([month, entries]) => ({
      month,
      entries,
    }));
    // Sort groups
    return result.sort((a, b) =>
      sort === "desc"
        ? b.month.localeCompare(a.month)
        : a.month.localeCompare(b.month)
    );
  }, [items, sort]);

  if (isLoading) return <PageSpinner />;
  if (isError)
    return (
      <ErrorState
        message="Could not load entries."
        onRetry={() => refetch()}
      />
    );

  return (
    <div className="space-y-5">
      <FilterBar
        filters={filters}
        onChange={setFilters}
        sort={sort}
        onSortChange={setSort}
      />

      {data?.total === 0 && (
        <EmptyState
          icon={ScrollText}
          title="No entries yet"
          description="Start tracking your work, learning and achievements."
          action={{
            label: "Add your first entry",
            onClick: () => router.push("/entries/new"),
          }}
        />
      )}

      {data && data.total > 0 && grouped.length === 0 && (
        <EmptyState
          icon={ScrollText}
          title="No results"
          description="Try different search terms or remove some filters."
        />
      )}

      {/* Grouped timeline */}
      <div className="space-y-8">
        {grouped.map(({ month, entries }) => (
          <section key={month} aria-label={formatMonthYear(month + "-01")}>
            {/* Month header */}
            <div className="flex items-center gap-3 mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {formatMonthYear(month + "-01")}
              </h2>
              <span className="text-xs text-muted-foreground">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </span>
              <div className="flex-1 border-t" aria-hidden="true" />
            </div>

            {/* Entry cards */}
            <div className="space-y-2">
              {entries.map((entry) => (
                <EntryCard key={entry.id} entry={entry} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Pagination */}
      {data && data.total > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={(filters.page ?? 1) <= 1}
            onClick={() =>
              setFilters((f) => ({ ...f, page: Math.max(1, (f.page ?? 1) - 1) }))
            }
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {filters.page ?? 1} of {Math.ceil(data.total / PAGE_SIZE)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={(filters.page ?? 1) * PAGE_SIZE >= data.total}
            onClick={() =>
              setFilters((f) => ({ ...f, page: (f.page ?? 1) + 1 }))
            }
          >
            Next
          </Button>
        </div>
      )}

      {/* Total count */}
      {data && data.total > 0 && (
        <p className="text-xs text-center text-muted-foreground pb-2">
          Showing {data.items.length} of {data.total} entries
        </p>
      )}
    </div>
  );
}
