"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { EntryForm } from "@/components/entries/entry-form";
import { useCreateEntry } from "@/hooks/use-entries";
import { toast } from "@/hooks/use-toast";
import type { EntryFormValues } from "@/components/entries/entry-form-schema";

export default function NewEntryPage() {
  const router = useRouter();
  const { mutateAsync, isPending } = useCreateEntry();

  async function handleSubmit(values: EntryFormValues) {
    try {
      await mutateAsync(values);
      toast({ title: "Entry saved" });
      router.push("/timeline");
    } catch (err) {
      toast({
        title: "Could not save entry",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
    }
  }

  async function handleSaveAnother(values: EntryFormValues) {
    try {
      await mutateAsync(values);
      toast({ title: "Entry saved — ready for another" });
    } catch (err) {
      toast({
        title: "Could not save entry",
        description: err instanceof Error ? err.message : undefined,
        variant: "destructive",
      });
      throw err; // Let the form know so it doesn't reset
    }
  }

  return (
    <>
      <PageHeader
        title="Add entry"
        description="Record a work activity, learning or achievement."
      />
      <div className="max-w-2xl">
        <EntryForm
          onSubmit={handleSubmit}
          showSaveAnother
          onSaveAnother={handleSaveAnother}
          isSubmitting={isPending}
        />
      </div>
    </>
  );
}
