import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { MessageSquare, FileText, ListTree } from "lucide-react";
import { Badge, CaseTypeBadge } from "@/components/ui/badge";
import { CaseStatusToggle } from "@/components/dashboard/case-status-toggle";
import { formatHearingDate } from "@/lib/format";
import type { Case } from "@/lib/types";

function QuickAction({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      title={label}
      aria-label={label}
      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
    </Link>
  );
}

export function CaseCard({ kase }: { kase: Case }) {
  return (
    <div className="group relative flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/cases/${kase.id}`}
        prefetch={false}
        aria-label={kase.title}
        className="absolute inset-0 z-0 rounded-xl"
      />
      <div className="pointer-events-none flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-gray-900">{kase.title}</p>
        <div className="flex shrink-0 items-center gap-1.5">
          {kase.status === "solved" && (
            <Badge className="bg-emerald-50 text-emerald-700">Solved</Badge>
          )}
          <CaseTypeBadge caseType={kase.caseType} />
        </div>
      </div>
      {kase.court && <p className="pointer-events-none text-xs text-gray-500">{kase.court}</p>}
      <div className="pointer-events-none mt-1 border-t border-gray-100 pt-2 text-xs text-gray-500">
        {kase.nextHearingAt ? (
          <>
            <span className="text-gray-400">Next hearing</span>{" "}
            <span className="font-medium text-gray-700">
              {formatHearingDate(kase.nextHearingAt)}
            </span>
          </>
        ) : (
          <span className="text-gray-400">No hearing scheduled</span>
        )}
      </div>
      <div className="relative z-10 -mx-1 -mb-1 mt-1 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
        <QuickAction href={`/cases/${kase.id}`} icon={MessageSquare} label="Chat" />
        <QuickAction href={`/cases/${kase.id}/documents`} icon={FileText} label="Documents" />
        <QuickAction href={`/cases/${kase.id}/timeline`} icon={ListTree} label="Timeline" />
        <CaseStatusToggle caseId={kase.id} status={kase.status} />
      </div>
    </div>
  );
}
