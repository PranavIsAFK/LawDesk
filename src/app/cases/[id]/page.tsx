import { notFound } from "next/navigation";
import { getCase, listDocuments } from "@/lib/db/queries";
import { ChatPanel } from "@/components/case/chat-panel";
import { EditNextHearing } from "@/components/case/edit-next-hearing";
import { formatShortDate } from "@/lib/format";

export default function CaseOverviewPage({ params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  const documents = listDocuments(params.id);
  const parsedCount = documents.filter((d) => d.status === "parsed").length;
  const hasDocuments = parsedCount > 0;

  return (
    <div className="mx-auto grid h-full max-w-6xl grid-cols-1 gap-6 px-8 py-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <div className="rounded-lg border border-gray-200 bg-white p-5">
          <h1 className="text-lg font-semibold text-gray-900">{kase.title}</h1>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-gray-400">Court</dt>
              <dd className="mt-0.5 text-gray-800">{kase.court ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Case number</dt>
              <dd className="mt-0.5 text-gray-800">{kase.caseNumber ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Next hearing</dt>
              <dd className="mt-0.5 text-gray-800">
                <EditNextHearing
                  caseId={kase.id}
                  nextHearingAt={kase.nextHearingAt}
                  nextHearingLocation={kase.nextHearingLocation}
                />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Documents indexed</dt>
              <dd className="mt-0.5 text-gray-800">
                {parsedCount} / {documents.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-gray-400">Created</dt>
              <dd className="mt-0.5 text-gray-800">{formatShortDate(kase.createdAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-dashed border-gray-200 bg-white p-5 text-sm text-gray-500">
          Use the sidebar to upload documents, generate a case timeline, or open Research,
          Drafting, and Mock Hearing tools for this case.
        </div>
      </div>

      <div className="min-h-[420px]">
        <ChatPanel caseId={kase.id} hasDocuments={hasDocuments} />
      </div>
    </div>
  );
}
