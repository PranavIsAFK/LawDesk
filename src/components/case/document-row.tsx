import { AlertTriangle, FileText } from "lucide-react";
import { DocumentStatusBadge } from "@/components/ui/badge";
import { formatFileSize, formatRelativeTime } from "@/lib/format";
import type { CaseDocument } from "@/lib/types";

export function DocumentRow({ document: doc }: { document: CaseDocument }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-gray-100">
        <FileText className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <a
          href={`/api/documents/${doc.id}/file`}
          target="_blank"
          rel="noreferrer"
          className="truncate text-sm font-medium text-gray-900 hover:underline"
        >
          {doc.filename}
        </a>
        <p className="text-xs text-gray-400">
          {formatFileSize(doc.fileSize)}
          {doc.pageCount ? ` · ${doc.pageCount} page${doc.pageCount === 1 ? "" : "s"}` : ""} ·{" "}
          {formatRelativeTime(doc.createdAt)}
        </p>
        {doc.status === "error" && doc.errorMessage && (
          <p className="mt-0.5 text-xs text-red-600">{doc.errorMessage}</p>
        )}
        {doc.status === "parsed" && doc.lowConfidencePages > 0 && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-amber-600">
            <AlertTriangle className="h-3 w-3" strokeWidth={2} />
            {doc.lowConfidencePages} page{doc.lowConfidencePages === 1 ? "" : "s"} yielded very
            little text — may be scanned and need OCR (not yet supported).
          </p>
        )}
      </div>
      <DocumentStatusBadge status={doc.status} />
    </div>
  );
}
