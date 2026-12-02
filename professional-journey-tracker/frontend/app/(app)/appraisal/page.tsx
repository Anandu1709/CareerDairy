import { PageHeader } from "@/components/ui/page-header";
import { AppraisalContent } from "./appraisal-content";

export default function AppraisalPage() {
  return (
    <>
      <PageHeader
        title="Appraisal"
        description="Half-yearly and annual summaries with evidence."
        className="print:hidden"
      />
      <AppraisalContent />
    </>
  );
}
