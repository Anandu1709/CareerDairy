"use client";

import Link from "next/link";
import { Pencil, Link as LinkIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteEntryDialog } from "./delete-entry-dialog";
import { formatDate } from "@/lib/format";
import type { Entry } from "@/types";
import { cn } from "@/lib/utils";

interface EntryCardProps {
  entry: Entry;
  compact?: boolean;
}

export function EntryCard({ entry, compact = false }: EntryCardProps) {
  const hasEvidence = entry.evidence_links.length > 0;
  const dateLabel =
    entry.end_date && entry.end_date !== entry.start_date
      ? `${formatDate(entry.start_date)} → ${formatDate(entry.end_date)}`
      : formatDate(entry.start_date);

  return (
    <article
      className={cn(
        "group relative rounded-xl border bg-card transition-shadow hover:shadow-sm",
        compact ? "px-4 py-3" : "px-4 py-4"
      )}
    >
      {/* Top row: title + actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Link
            href={`/entries/${entry.id}`}
            className="font-medium text-sm hover:underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            {entry.title}
          </Link>
          <p className="text-xs text-muted-foreground mt-0.5">{dateLabel}</p>
        </div>

        {/* Action buttons — always visible on mobile, hover on desktop */}
        <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity shrink-0">
          {hasEvidence && (
            <span
              title={`${entry.evidence_links.length} evidence link${entry.evidence_links.length > 1 ? "s" : ""}`}
              aria-label={`${entry.evidence_links.length} evidence links`}
              className="flex items-center gap-0.5 text-xs text-muted-foreground"
            >
              <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums">{entry.evidence_links.length}</span>
            </span>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Edit entry"
            nativeButton={false}
            render={<Link href={`/entries/${entry.id}`} />}
            className="text-muted-foreground hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <DeleteEntryDialog
            entryId={entry.id}
            entryTitle={entry.title}
          />
        </div>
      </div>

      {/* Description snippet */}
      {!compact && entry.description && (
        <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">
          {entry.description}
        </p>
      )}

      {/* Outcome snippet */}
      {!compact && entry.outcome && (
        <p className="mt-1 text-xs text-foreground/70 line-clamp-1 italic">
          {entry.outcome}
        </p>
      )}

      {/* Badges row */}
      {(entry.project || entry.category || entry.skills.length > 0) && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {entry.project && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {entry.project}
            </Badge>
          )}
          {entry.category && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {entry.category}
            </Badge>
          )}
          {entry.skills.slice(0, 4).map((skill) => (
            <Badge
              key={skill}
              variant="outline"
              className="text-[10px] px-1.5 py-0 bg-primary/5"
            >
              {skill}
            </Badge>
          ))}
          {entry.skills.length > 4 && (
            <span className="text-[10px] text-muted-foreground self-center">
              +{entry.skills.length - 4} more
            </span>
          )}
        </div>
      )}
    </article>
  );
}
