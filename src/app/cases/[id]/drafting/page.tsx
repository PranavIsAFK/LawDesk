import { notFound } from "next/navigation";
import { getCase } from "@/lib/db/queries";
import { DraftStudio } from "@/components/case/draft-studio";

export default function DraftingPage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <DraftStudio caseId={kase.id} />
    </div>
  );
}
