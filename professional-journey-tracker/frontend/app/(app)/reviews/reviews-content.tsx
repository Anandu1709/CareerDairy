"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { EntryCard } from "@/components/entries/entry-card";
import { useEntries } from "@/hooks/use-entries";
import {
  useCreateReview,
  useReviews,
  useUpdateReview,
} from "@/hooks/use-reviews";
import { toast } from "@/hooks/use-toast";
import {
  currentMonthStart,
  currentWeekStart,
  formatDate,
  formatMonthYear,
} from "@/lib/format";
import type { Review } from "@/types";

function toLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getWeekBounds(anchorStart: string): { start: string; end: string } {
  const d = new Date(anchorStart + "T00:00:00");
  const end = new Date(d);
  end.setDate(d.getDate() + 6);
  return { start: toLocalISO(d), end: toLocalISO(end) };
}

function shiftWeek(anchorStart: string, deltaWeeks: number): string {
  const d = new Date(anchorStart + "T00:00:00");
  d.setDate(d.getDate() + deltaWeeks * 7);
  return toLocalISO(d);
}

function getMonthBounds(anchorStart: string): { start: string; end: string } {
  const d = new Date(anchorStart + "T00:00:00");
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { start: toLocalISO(start), end: toLocalISO(end) };
}

function shiftMonth(anchorStart: string, deltaMonths: number): string {
  const d = new Date(anchorStart + "T00:00:00");
  const shifted = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1);
  return toLocalISO(shifted);
}

export function ReviewsContent() {
  const [reviewType, setReviewType] = useState<"weekly" | "monthly">("weekly");
  const [weekAnchor, setWeekAnchor] = useState<string>(() => currentWeekStart());
  const [monthAnchor, setMonthAnchor] = useState<string>(() =>
    currentMonthStart()
  );

  const period = useMemo(() => {
    return reviewType === "weekly"
      ? getWeekBounds(weekAnchor)
      : getMonthBounds(monthAnchor);
  }, [reviewType, weekAnchor, monthAnchor]);

  const {
    data: reviewsData,
    isLoading: reviewsLoading,
    isError: reviewsError,
    refetch: refetchReviews,
  } = useReviews({ review_type: reviewType, page_size: 100 });

  const existingReview: Review | undefined = useMemo(() => {
    return reviewsData?.items.find((r) => r.period_start === period.start);
  }, [reviewsData?.items, period.start]);

  const {
    data: entriesData,
    isLoading: entriesLoading,
    isError: entriesError,
  } = useEntries({
    start_date: period.start,
    end_date: period.end,
    sort: "desc",
    page_size: 100,
  });

  function handlePrev() {
    if (reviewType === "weekly") {
      setWeekAnchor((w) => shiftWeek(w, -1));
    } else {
      setMonthAnchor((m) => shiftMonth(m, -1));
    }
  }

  function handleNext() {
    if (reviewType === "weekly") {
      setWeekAnchor((w) => shiftWeek(w, 1));
    } else {
      setMonthAnchor((m) => shiftMonth(m, 1));
    }
  }

  function handleCurrent() {
    if (reviewType === "weekly") {
      setWeekAnchor(currentWeekStart());
    } else {
      setMonthAnchor(currentMonthStart());
    }
  }

  if (reviewsLoading) return <PageSpinner />;
  if (reviewsError) {
    return (
      <ErrorState
        message="Could not load reviews."
        onRetry={() => refetchReviews()}
      />
    );
  }

  const periodLabel =
    reviewType === "weekly"
      ? `${formatDate(period.start)} – ${formatDate(period.end)}`
      : formatMonthYear(period.start);

  const pastReviews = reviewsData?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Type tabs + Period switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={reviewType}
          onValueChange={(v) => setReviewType(v as "weekly" | "monthly")}
        >
          <TabsList>
            <TabsTrigger value="weekly">Weekly</TabsTrigger>
            <TabsTrigger value="monthly">Monthly</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handlePrev}
            aria-label={`Previous ${reviewType === "weekly" ? "week" : "month"}`}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium min-w-[170px] text-center">
            {periodLabel}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={handleNext}
            aria-label={`Next ${reviewType === "weekly" ? "week" : "month"}`}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCurrent}
          >
            Current {reviewType === "weekly" ? "week" : "month"}
          </Button>
          {existingReview ? (
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Saved
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1 text-amber-600 dark:text-amber-400">
              <Clock className="h-3 w-3" />
              Not saved yet
            </Badge>
          )}
        </div>
      </div>

      {/* Main two-column area: Form + Period entries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Review Form */}
        <ReviewForm
          key={`${reviewType}-${period.start}-${existingReview?.id ?? "new"}`}
          reviewType={reviewType}
          period={period}
          existingReview={existingReview}
        />

        {/* Entries in this period */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Entries in this period ({entriesData?.total ?? 0})
            </h2>
            <Link
              href="/entries/new"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <Plus className="h-3.5 w-3.5" />
              Add entry
            </Link>
          </div>

          {entriesLoading ? (
            <PageSpinner />
          ) : entriesError ? (
            <ErrorState message="Could not load period entries." />
          ) : !entriesData?.items.length ? (
            <EmptyState
              icon={ClipboardList}
              title="No entries in this period"
              description="Log entries for these dates to see them here while writing your review."
            />
          ) : (
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {entriesData.items.map((entry) => (
                <EntryCard key={entry.id} entry={entry} compact />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Past reviews list */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">
          Saved {reviewType} reviews ({pastReviews.length})
        </h2>

        {pastReviews.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No {reviewType} reviews saved yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {pastReviews.map((rev) => {
              const isSelected = rev.period_start === period.start;
              return (
                <Card
                  key={rev.id}
                  className={isSelected ? "border-primary" : undefined}
                >
                  <CardContent className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium">
                        {rev.review_type === "weekly"
                          ? `${formatDate(rev.period_start)} – ${formatDate(rev.period_end)}`
                          : formatMonthYear(rev.period_start)}
                      </p>
                      {rev.summary ? (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {rev.summary}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">
                          No summary written
                        </p>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant={isSelected ? "secondary" : "outline"}
                      size="sm"
                      onClick={() => {
                        if (rev.review_type === "weekly") {
                          setWeekAnchor(rev.period_start);
                        } else {
                          setMonthAnchor(rev.period_start);
                        }
                      }}
                    >
                      {isSelected ? "Viewing" : "Open"}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface ReviewFormProps {
  reviewType: "weekly" | "monthly";
  period: { start: string; end: string };
  existingReview?: Review;
}

function ReviewForm({ reviewType, period, existingReview }: ReviewFormProps) {
  const [summary, setSummary] = useState(existingReview?.summary ?? "");
  const [challenges, setChallenges] = useState(existingReview?.challenges ?? "");
  const [learnings, setLearnings] = useState(existingReview?.learnings ?? "");
  const [nextSteps, setNextSteps] = useState(existingReview?.next_steps ?? "");

  const createMutation = useCreateReview();
  const updateMutation = useUpdateReview(existingReview?.id ?? "");
  const isSaving = createMutation.isPending || updateMutation.isPending;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      summary: summary.trim() || null,
      challenges: challenges.trim() || null,
      learnings: learnings.trim() || null,
      next_steps: nextSteps.trim() || null,
    };

    try {
      if (existingReview) {
        await updateMutation.mutateAsync(payload);
        toast({ title: "Review updated" });
      } else {
        await createMutation.mutateAsync({
          review_type: reviewType,
          period_start: period.start,
          period_end: period.end,
          ...payload,
        });
        toast({ title: "Review saved" });
      }
    } catch (err) {
      toast({
        title: "Failed to save review",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  }

  return (
    <Card className="lg:col-span-7">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          {reviewType === "weekly" ? "Weekly Reflection" : "Monthly Reflection"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="review-summary">Summary</Label>
            <Textarea
              id="review-summary"
              rows={3}
              placeholder="Key highlights, deliverables, and wins for this period..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="review-challenges">Challenges</Label>
            <Textarea
              id="review-challenges"
              rows={2}
              placeholder="Blockers, tough problems, or things that slowed you down..."
              value={challenges}
              onChange={(e) => setChallenges(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="review-learnings">Learnings</Label>
            <Textarea
              id="review-learnings"
              rows={2}
              placeholder="New skills, technical insights, or process lessons..."
              value={learnings}
              onChange={(e) => setLearnings(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="review-next-steps">Next Steps</Label>
            <Textarea
              id="review-next-steps"
              rows={2}
              placeholder="Priorities and goals for the next period..."
              value={nextSteps}
              onChange={(e) => setNextSteps(e.target.value)}
            />
          </div>

          <div className="flex justify-end pt-1">
            <Button type="submit" disabled={isSaving}>
              {isSaving
                ? "Saving..."
                : existingReview
                  ? "Update Review"
                  : "Save Review"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
