import { PageHeader } from "@/components/ui/page-header";
import { LinkButton } from "@/components/ui/link-button";
import { Plus } from "lucide-react";
import { TimelineContent } from "./timeline-content";

export default function TimelinePage() {
  return (
    <>
      <PageHeader
        title="Timeline"
        description="Your full professional history."
      >
        <LinkButton href="/entries/new" size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add entry
        </LinkButton>
      </PageHeader>
      <TimelineContent />
    </>
  );
}
