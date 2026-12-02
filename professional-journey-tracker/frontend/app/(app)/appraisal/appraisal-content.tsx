"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  Printer,
  Trophy,
  BookOpen,
  Briefcase,
  Lightbulb,
  Link2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { useAppraisalSummary } from "@/hooks/use-dashboard";
import { useEntries } from "@/hooks/use-entries";
import { toast } from "@/hooks/use-toast";
import { apiClient } from "@/lib/api-client";
import { formatDate } from "@/lib/format";

type Preset = "h1" | "full" | "custom";

export function AppraisalContent() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [year, setYear] = useState<number>(currentYear);
  const [preset, setPreset] = useState<Preset>(currentMonth <= 6 ? "h1" : "full");
  const [customStart, setCustomStart] = useState<string>(`${currentYear}-01-01`);
  const [customEnd, setCustomEnd] = useState<string>(`${currentYear}-12-31`);
  const [isExporting, setIsExporting] = useState(false);

  const years = useMemo(
    () => Array.from({ length: 5 }, (_, i) => currentYear - i),
    [currentYear]
  );

  const { startDate, endDate } = useMemo(() => {
    if (preset === "h1") {
      return { startDate: `${year}-01-01`, endDate: `${year}-06-30` };
    }
    if (preset === "full") {
      return { startDate: `${year}-01-01`, endDate: `${year}-12-31` };
    }
    return { startDate: customStart, endDate: customEnd };
  }, [preset, year, customStart, customEnd]);

  const invalidRange = Boolean(startDate && endDate && endDate < startDate);

  const {
    data: summary,
    isLoading: summaryLoading,
    isError: summaryError,
    refetch: refetchSummary,
  } = useAppraisalSummary(
    invalidRange ? "" : startDate,
    invalidRange ? "" : endDate
  );

  const {
    data: entriesData,
    isLoading: entriesLoading,
  } = useEntries(
    invalidRange
      ? { page_size: 100 }
      : {
          start_date: startDate,
          end_date: endDate,
          sort: "asc",
          page_size: 100,
        }
  );

  async function handleExportCsv() {
    if (invalidRange || !startDate || !endDate) return;
    setIsExporting(true);
    try {
      const res = await apiClient.fetchRaw(
        `/entries/export?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`
      );
      if (!res.ok) {
        throw new Error(`Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `entries-${startDate}-to-${endDate}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "CSV exported" });
    } catch (err) {
      toast({
        title: "CSV export failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6">
      {/* Controls bar (hidden when printing) */}
      <Card className="print:hidden">
        <CardContent className="p-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-end gap-3">
            {/* Preset buttons */}
            <div className="space-y-1.5">
              <Label className="text-xs">Period</Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={preset === "h1" ? "default" : "outline"}
                  onClick={() => setPreset("h1")}
                >
                  Jan–Jun
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={preset === "full" ? "default" : "outline"}
                  onClick={() => setPreset("full")}
                >
                  Jan–Dec
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={preset === "custom" ? "default" : "outline"}
                  onClick={() => setPreset("custom")}
                >
                  Custom
                </Button>
              </div>
            </div>

            {/* Year selector for presets */}
            {preset !== "custom" ? (
              <div className="space-y-1.5">
                <Label htmlFor="appraisal-year" className="text-xs">
                  Year
                </Label>
                <select
                  id="appraisal-year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-start" className="text-xs">
                    Start date
                  </Label>
                  <Input
                    id="custom-start"
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-8 w-auto"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="custom-end" className="text-xs">
                    End date
                  </Label>
                  <Input
                    id="custom-end"
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-8 w-auto"
                  />
                </div>
              </>
            )}
          </div>

          {/* Export & Print buttons */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              disabled={isExporting || invalidRange}
              className="gap-1.5"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isExporting ? "Exporting..." : "Export CSV"}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handlePrint}
              disabled={invalidRange}
              className="gap-1.5"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print / Save PDF
            </Button>
          </div>
        </CardContent>
      </Card>

      {invalidRange && (
        <ErrorState message="End date must be on or after start date." />
      )}

      {!invalidRange && summaryLoading && <PageSpinner />}

      {!invalidRange && summaryError && (
        <ErrorState
          message="Could not load appraisal summary."
          onRetry={() => refetchSummary()}
        />
      )}

      {!invalidRange && summary && (
        <div className="space-y-6">
          {/* Print period banner */}
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <h2 className="text-lg font-semibold">
                Appraisal Summary: {formatDate(summary.start_date)} –{" "}
                {formatDate(summary.end_date)}
              </h2>
              <p className="text-xs text-muted-foreground">
                {summary.total_entries} work{" "}
                {summary.total_entries === 1 ? "entry" : "entries"} with{" "}
                {summary.total_evidence} evidence{" "}
                {summary.total_evidence === 1 ? "link" : "links"}
              </p>
            </div>
          </div>

          {summary.total_entries === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No entries in this period"
              description="Try selecting a different date range or add entries for this period."
            />
          ) : (
            <>
              {/* Overview stats */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      Total Entries
                    </CardTitle>
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold">
                      {summary.total_entries}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      Evidence Links
                    </CardTitle>
                    <Link2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold">
                      {summary.total_evidence}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      Projects
                    </CardTitle>
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold">
                      {summary.by_project.filter((p) => p.project).length}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-1 pt-4 px-4">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      Skills Used
                    </CardTitle>
                    <Lightbulb className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold">
                      {summary.top_skills.length}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Project & Category breakdowns */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      By Project
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {summary.by_project.map(({ project, count }) => {
                      const pct = Math.round(
                        (count / summary.total_entries) * 100
                      );
                      return (
                        <div key={project ?? "unassigned"} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium truncate">
                              {project ?? "Unassigned"}
                            </span>
                            <span className="text-muted-foreground shrink-0 ml-2">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      By Category
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {summary.by_category.map(({ category, count }) => {
                      const pct = Math.round(
                        (count / summary.total_entries) * 100
                      );
                      return (
                        <div key={category ?? "uncategorized"} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium truncate">
                              {category ?? "Uncategorized"}
                            </span>
                            <span className="text-muted-foreground shrink-0 ml-2">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full bg-primary/70 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Top Skills */}
              {summary.top_skills.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Top Skills
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-wrap gap-2">
                    {summary.top_skills.map(({ skill, count }) => (
                      <Badge key={skill} variant="secondary" className="text-xs">
                        {skill} ({count})
                      </Badge>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Key Outcomes */}
              {summary.outcomes.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Key Outcomes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm">
                      {summary.outcomes.map((outcome, idx) => (
                        <li key={idx}>{outcome}</li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Detailed Entries & Evidence */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">
                  Entries &amp; Evidence ({entriesData?.total ?? summary.total_entries})
                </h3>
                {entriesLoading ? (
                  <PageSpinner />
                ) : (
                  <div className="space-y-3">
                    {entriesData?.items.map((entry) => (
                      <Card key={entry.id} className="break-inside-avoid">
                        <CardContent className="p-4 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <Link
                                href={`/entries/${entry.id}`}
                                className="text-sm font-semibold hover:underline"
                              >
                                {entry.title}
                              </Link>
                              <p className="text-xs text-muted-foreground">
                                {formatDate(entry.start_date)}
                                {entry.end_date &&
                                entry.end_date !== entry.start_date
                                  ? ` → ${formatDate(entry.end_date)}`
                                  : ""}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-1 justify-end">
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
                          </div>

                          {entry.description && (
                            <p className="text-xs text-muted-foreground whitespace-pre-line">
                              {entry.description}
                            </p>
                          )}

                          {entry.outcome && (
                            <p className="text-xs">
                              <span className="font-medium">Outcome: </span>
                              {entry.outcome}
                            </p>
                          )}

                          {entry.evidence_links.length > 0 && (
                            <div className="pt-1 flex flex-wrap gap-2">
                              {entry.evidence_links.map((ev, i) => (
                                <a
                                  key={i}
                                  href={ev.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                  <ExternalLink className="h-3 w-3 shrink-0" />
                                  <span>{ev.label}</span>
                                  <span className="hidden print:inline text-muted-foreground">
                                    ({ev.url})
                                  </span>
                                </a>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

