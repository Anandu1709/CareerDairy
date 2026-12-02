"use client";

import { useState } from "react";
import { useProjects } from "@/hooks/use-metadata";
import { useEntries } from "@/hooks/use-entries";
import { PageSpinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/error-state";
import { EmptyState } from "@/components/ui/empty-state";
import { EntryCard } from "@/components/entries/entry-card";
import { Badge } from "@/components/ui/badge";
import { Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProjectsContent() {
  const { data: projects, isLoading, isError } = useProjects();
  const [selected, setSelected] = useState<string | null>(null);

  if (isLoading) return <PageSpinner />;
  if (isError) return <ErrorState message="Could not load projects." />;
  if (!projects || projects.length === 0)
    return (
      <EmptyState
        icon={Briefcase}
        title="No projects yet"
        description="Add a project to your entries to see them grouped here."
      />
    );

  const activeProject = selected ?? projects[0]?.name;

  return (
    <div className="flex gap-6 flex-col md:flex-row">
      {/* Project list */}
      <nav
        aria-label="Projects"
        className="md:w-52 shrink-0 flex flex-row md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0"
      >
        {projects.map((p) => (
          <button
            key={p.name}
            onClick={() => setSelected(p.name)}
            className={cn(
              "flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm text-left whitespace-nowrap transition-colors",
              activeProject === p.name
                ? "bg-primary text-primary-foreground"
                : "hover:bg-accent text-muted-foreground hover:text-foreground"
            )}
            aria-current={activeProject === p.name ? "true" : undefined}
          >
            <span className="truncate">{p.name}</span>
            <Badge
              variant={activeProject === p.name ? "outline" : "secondary"}
              className="text-[10px] shrink-0"
            >
              {p.count}
            </Badge>
          </button>
        ))}
      </nav>

      {/* Entries for selected project */}
      <div className="flex-1 min-w-0">
        {activeProject && (
          <ProjectEntries project={activeProject} />
        )}
      </div>
    </div>
  );
}

function ProjectEntries({ project }: { project: string }) {
  const { data, isLoading, isError } = useEntries({
    project,
    sort: "desc",
    page_size: 100,
  });

  if (isLoading) return <PageSpinner />;
  if (isError) return <ErrorState message="Could not load entries." />;
  if (!data?.items.length)
    return (
      <EmptyState
        icon={Briefcase}
        title="No entries for this project"
      />
    );

  return (
    <div className="space-y-2">
      {data.items.map((entry) => (
        <EntryCard key={entry.id} entry={entry} compact />
      ))}
    </div>
  );
}
