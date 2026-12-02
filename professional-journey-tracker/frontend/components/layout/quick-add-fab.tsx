"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { usePathname } from "next/navigation";

/**
 * Floating Action Button — visible on mobile only,
 * hidden on the new-entry page (no point showing it there).
 */
export function QuickAddFab() {
  const pathname = usePathname();
  if (pathname.startsWith("/entries")) return null;

  return (
    <Link
      href="/entries/new"
      aria-label="Add new entry"
      className="
        fixed bottom-20 right-4 z-50
        md:hidden print:hidden
        flex h-14 w-14 items-center justify-center
        rounded-full bg-primary text-primary-foreground shadow-lg
        hover:bg-primary/90 active:scale-95 transition-transform
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
      "
    >
      <Plus className="h-6 w-6" aria-hidden="true" />
    </Link>
  );
}
