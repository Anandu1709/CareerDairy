/**
 * Thin wrapper around the base-ui toast manager so components
 * can call toast({ title, description, variant }) without importing
 * the toast primitive directly.
 */
import { toast as _toast } from "@/components/ui/toast";

interface ToastOptions {
  title: string;
  description?: string;
  /** "destructive" maps to type "error" */
  variant?: "default" | "destructive";
}

export function toast({ title, description, variant }: ToastOptions) {
  _toast.add({
    title,
    description,
    type: variant === "destructive" ? "error" : "success",
    timeout: 4000,
  });
}
