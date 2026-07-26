import { notFound } from "next/navigation";
import { getCase } from "@/lib/db/queries";
import { MockHearing } from "@/components/case/mock-hearing";

export default function MockHearingPage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <MockHearing caseId={kase.id} />
    </div>
  );
}
