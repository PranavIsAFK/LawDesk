import { notFound } from "next/navigation";
import { getCase, listDocuments } from "@/lib/db/queries";
import { DocumentsManager } from "@/components/case/documents-manager";

export default function DocumentsPage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  const documents = listDocuments(params.id);

  return (
    <div className="mx-auto max-w-3xl px-8 py-6">
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-gray-900">Documents</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Upload once — every AI feature in this case reads from this shared index.
        </p>
      </div>

      <DocumentsManager caseId={kase.id} initialDocuments={documents} />
    </div>
  );
}
