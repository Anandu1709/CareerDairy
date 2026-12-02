"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "./nav-items";
import { Separator } from "@/components/ui/separator";
import { BriefcaseBusiness } from "lucide-react";

interface SidebarProps {
  userMenu?: React.ReactNode;
}

export function Sidebar({ userMenu }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden md:flex print:hidden flex-col w-60 shrink-0 border-r bg-background h-screen sticky top-0">
      {/* Brand */}
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="rounded-md bg-primary p-1.5">
          <BriefcaseBusiness className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="font-semibold text-sm leading-tight">
          Journey
          <br />
          Tracker
        </span>
      </div>

      <Separator />

      {/* Nav links */}
      <nav aria-label="Main navigation" className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* User menu slot — rendered by parent server component */}
      {userMenu}
    </aside>
  );
}
