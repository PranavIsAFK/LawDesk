import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { listCases } from "@/lib/db/queries";
import { CaseTypeBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateFirstCaseButton } from "@/components/dashboard/create-first-case-button";
import { formatHearingDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function CasesPage() {
  const cases = listCases();

  return (
    <div className="mx-auto max-w-6xl px-8 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Cases</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {cases.length} case{cases.length === 1 ? "" : "s"} in your workspace.
          </p>
        </div>
        <CreateFirstCaseButton />
      </div>

      {cases.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No cases yet"
          description="Create your first case to start uploading documents and working with LawDesk's AI tools."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-400">
                <th className="px-4 py-2.5 font-medium">Case</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Court</th>
                <th className="px-4 py-2.5 font-medium">Next hearing</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/cases/${c.id}`} prefetch={false} className="font-medium text-gray-900 hover:underline">
                      {c.title}
                    </Link>
                    {c.caseNumber && (
                      <span className="ml-2 text-xs text-gray-400">{c.caseNumber}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <CaseTypeBadge caseType={c.caseType} />
                  </td>
                  <td className="px-4 py-3 text-gray-500">{c.court ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-500">
                    {c.nextHearingAt ? formatHearingDate(c.nextHearingAt) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
