import {
  LayoutDashboard,
  ScrollText,
  BookOpen,
  ClipboardList,
  Trophy,
  FolderKanban,
} from "lucide-react";

export const NAV_ITEMS = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Timeline",
    href: "/timeline",
    icon: ScrollText,
  },
  {
    label: "Projects",
    href: "/projects",
    icon: FolderKanban,
  },
  {
    label: "Entries",
    href: "/entries/new",
    icon: BookOpen,
  },
  {
    label: "Reviews",
    href: "/reviews",
    icon: ClipboardList,
  },
  {
    label: "Appraisal",
    href: "/appraisal",
    icon: Trophy,
  },
] as const;
