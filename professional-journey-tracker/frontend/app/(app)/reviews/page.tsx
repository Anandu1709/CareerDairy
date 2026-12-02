import { PageHeader } from "@/components/ui/page-header";
import { ReviewsContent } from "./reviews-content";

export default function ReviewsPage() {
  return (
    <>
      <PageHeader
        title="Reviews"
        description="Weekly and monthly reflection records."
      />
      <ReviewsContent />
    </>
  );
}
