"use client";

import { use } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { EntryForm } from "@/components/entries/entry-form";
import { DeleteEntryDialog } from "@/components/entries/delete-entry-dialog";
import { useEntry, useUpdateEntry } from "@/hooks/use-entries";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { EntryFormValues } from "@/components/entries/entry-form-schema";

export default function EntryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { data: entry, isLoading, isError, refetch } = useEntry(id);
  const { mutateAsync, isPending } = useUpdateEntry(id);

  if (isLoading) return <PageSpinner />;
  if (isError || !entry)
    return (
      <ErrorState
        message="Could not load entry."
        onRetry={() => refetch()}
      />
    );

  const defaultValues: Partial<EntryFormValues> = {
    title: entry.title,
    description: entry.description ?? "",
    start_date: entry.start_date,
    end_date: entry.end_date ?? "",
    project: entry.project ?? "",
    category: entry.category ?? "",
    skills: entry.skills,
    outcome: entry.outcome ?? "",
    evidence_links: entry.evidence_links,
  };

  async function handleSubmit(values: EntryFormValues) {
    try {
      await mutateAsync(values);
      toast({ title: "Entry updated" });
      router.push("/timeline");
    } catch (err) {
      toast({
        title: "Could not update entry",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  }

  return (
    <>
      <PageHeader title="Edit entry">
        <DeleteEntryDialog
          entryId={id}
          entryTitle={entry.title}
          navigateAfter
          trigger={
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          }
        />
      </PageHeader>

      <div className="max-w-2xl">
        <EntryForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          submitLabel="Save changes"
          isSubmitting={isPending}
        />
      </div>
    </>
  );
}
