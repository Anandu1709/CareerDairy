import { PageHeader } from "@/components/ui/page-header";
import { DashboardContent } from "./dashboard-content";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your journey at a glance."
      />
      <DashboardContent />
    </>
  );
}
