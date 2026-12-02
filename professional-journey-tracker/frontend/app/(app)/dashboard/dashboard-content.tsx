"use client";

import { useDashboard } from "@/hooks/use-dashboard";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Briefcase, Lightbulb, Calendar } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/format";

export function DashboardContent() {
  const { data, isLoading, isError, refetch } = useDashboard();

  if (isLoading) return <PageSpinner />;
  if (isError)
    return (
      <ErrorState
        message="Could not load dashboard data."
        onRetry={() => refetch()}
      />
    );
  if (!data) return null;

  const stats = [
    {
      label: "Total Entries",
      value: data.total_entries,
      icon: BookOpen,
      href: "/timeline",
    },
    {
      label: "Projects",
      value: data.total_projects,
      icon: Briefcase,
      href: "/projects",
    },
    {
      label: "Skills",
      value: data.total_skills,
      icon: Lightbulb,
      href: "/timeline",
    },
    {
      label: "This Month",
      value: data.entries_this_month,
      icon: Calendar,
      href: "/timeline",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Review banners */}
      {(!data.current_week_review_exists || !data.current_month_review_exists) && (
        <div className="space-y-2">
          {!data.current_week_review_exists && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span className="text-amber-800 dark:text-amber-300">
                📋 Weekly review not saved yet for this week.
              </span>
              <Link
                href="/reviews"
                className="font-medium underline underline-offset-2 text-amber-800 dark:text-amber-300 shrink-0"
              >
                Write now
              </Link>
            </div>
          )}
          {!data.current_month_review_exists && (
            <div
              role="status"
              className="rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30 px-4 py-3 text-sm flex items-center justify-between gap-4"
            >
              <span className="text-blue-800 dark:text-blue-300">
                📅 Monthly review not saved yet for this month.
              </span>
              <Link
                href="/reviews"
                className="font-medium underline underline-offset-2 text-blue-800 dark:text-blue-300 shrink-0"
              >
                Write now
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href}>
            <Card className="hover:shadow-sm transition-shadow cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {label}
                </CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="text-2xl font-bold">{value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Recent entries */}
      <div>
        <h2 className="text-sm font-semibold mb-3">Recent entries</h2>
        {data.last_5_entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No entries yet.{" "}
            <Link href="/entries/new" className="underline underline-offset-2">
              Add your first entry.
            </Link>
          </p>
        ) : (
          <div className="space-y-2">
            {data.last_5_entries.map((entry) => (
              <Link
                key={entry.id}
                href={`/entries/${entry.id}`}
                className="block"
              >
                <Card className="hover:shadow-sm transition-shadow">
                  <CardContent className="px-4 py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {entry.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatDate(entry.start_date)}
                        {entry.end_date && entry.end_date !== entry.start_date
                          ? ` → ${formatDate(entry.end_date)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1 shrink-0 justify-end max-w-[120px]">
                      {entry.project && (
                        <Badge variant="secondary" className="text-[10px]">
                          {entry.project}
                        </Badge>
                      )}
                      {entry.category && (
                        <Badge variant="outline" className="text-[10px]">
                          {entry.category}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Entries per month mini chart */}
      {data.entries_per_month.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold mb-3">
            Entries per month (last 12 months)
          </h2>
          <Card>
            <CardContent className="px-4 py-4">
              <div className="flex items-end gap-1 h-16">
                {data.entries_per_month.map(({ month, count }) => {
                  const max = Math.max(
                    ...data.entries_per_month.map((m) => m.count),
                    1
                  );
                  const pct = Math.round((count / max) * 100);
                  return (
                    <div
                      key={month}
                      className="flex flex-col items-center gap-1 flex-1"
                      title={`${month}: ${count}`}
                    >
                      <div
                        className="w-full rounded-sm bg-primary/70 min-h-[2px]"
                        style={{ height: `${pct}%` }}
                        aria-label={`${month}: ${count} entries`}
                      />
                      <span className="text-[8px] text-muted-foreground rotate-45 origin-left hidden sm:block">
                        {month.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
