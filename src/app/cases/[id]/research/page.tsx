import { notFound } from "next/navigation";
import { getCase } from "@/lib/db/queries";
import { ResearchPanel } from "@/components/case/research-panel";

export default function ResearchPage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <ResearchPanel caseId={kase.id} />
    </div>
  );
}
