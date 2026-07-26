import { notFound } from "next/navigation";
import { getCase, listDocuments } from "@/lib/db/queries";
import { TimelineView } from "@/components/case/timeline-view";

export default function TimelinePage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  const hasDocuments = listDocuments(params.id).some((d) => d.status === "parsed");

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <TimelineView caseId={kase.id} hasDocuments={hasDocuments} />
    </div>
  );
}
