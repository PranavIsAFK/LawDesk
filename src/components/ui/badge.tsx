import clsx from "clsx";
import type { CaseType, DocumentStatus } from "@/lib/types";

export function Badge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        className
      )}
    >
      {children}
    </span>
  );
}

const caseTypeColors: Record<CaseType, string> = {
  Criminal: "bg-blue-50 text-blue-700",
  Civil: "bg-emerald-50 text-emerald-700",
  Family: "bg-purple-50 text-purple-700",
  Corporate: "bg-amber-50 text-amber-700",
  Other: "bg-gray-100 text-gray-700",
};

export function CaseTypeBadge({ caseType }: { caseType: CaseType }) {
  return <Badge className={caseTypeColors[caseType]}>{caseType}</Badge>;
}

// Extends the case-type badge colors into section headers/accents elsewhere
// on the dashboard, so the same type reads as the same color everywhere.
export const caseTypeAccent: Record<CaseType, { text: string; dot: string }> = {
  Criminal: { text: "text-blue-700", dot: "bg-blue-500" },
  Civil: { text: "text-emerald-700", dot: "bg-emerald-500" },
  Family: { text: "text-purple-700", dot: "bg-purple-500" },
  Corporate: { text: "text-amber-700", dot: "bg-amber-500" },
  Other: { text: "text-gray-700", dot: "bg-gray-400" },
};

const documentStatusConfig: Record<DocumentStatus, { label: string; className: string }> = {
  uploaded: { label: "Queued", className: "bg-gray-100 text-gray-600" },
  parsing: { label: "Parsing…", className: "bg-amber-50 text-amber-700" },
  parsed: { label: "Indexed", className: "bg-emerald-50 text-emerald-700" },
  error: { label: "Failed", className: "bg-red-50 text-red-700" },
};

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  const config = documentStatusConfig[status];
  return <Badge className={config.className}>{config.label}</Badge>;
}
