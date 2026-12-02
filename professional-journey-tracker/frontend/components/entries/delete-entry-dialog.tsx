"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useDeleteEntry } from "@/hooks/use-entries";
import { useRouter } from "next/navigation";
import { toast } from "@/hooks/use-toast";
import type { ReactElement } from "react";

interface DeleteEntryDialogProps {
  entryId: string;
  entryTitle: string;
  /** If true, navigates back to /timeline after deletion */
  navigateAfter?: boolean;
  /** Custom trigger element; if omitted, shows a small trash button */
  trigger?: ReactElement;
}

export function DeleteEntryDialog({
  entryId,
  entryTitle,
  navigateAfter = false,
  trigger,
}: DeleteEntryDialogProps) {
  const router = useRouter();
  const { mutateAsync, isPending } = useDeleteEntry();

  async function handleDelete() {
    try {
      await mutateAsync(entryId);
      toast({ title: "Entry deleted" });
      if (navigateAfter) router.push("/timeline");
    } catch {
      toast({
        title: "Could not delete entry",
        variant: "destructive",
      });
    }
  }

  const defaultTrigger = (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Delete entry"
      className="text-muted-foreground hover:text-destructive"
    >
      <Trash2 className="h-4 w-4" />
    </Button>
  );

  return (
    <AlertDialog>
      <AlertDialogTrigger render={trigger ?? defaultTrigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete entry?</AlertDialogTitle>
          <AlertDialogDescription>
            &ldquo;{entryTitle}&rdquo; will be permanently deleted. This cannot
            be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? "Deleting…" : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
