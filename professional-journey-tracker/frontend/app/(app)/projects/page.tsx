import { PageHeader } from "@/components/ui/page-header";
import { ProjectsContent } from "./projects-content";

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Entries grouped by project."
      />
      <ProjectsContent />
    </>
  );
}
