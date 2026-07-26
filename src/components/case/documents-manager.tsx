"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadDropzone } from "@/components/case/upload-dropzone";
import { DocumentRow } from "@/components/case/document-row";
import { EmptyState } from "@/components/ui/empty-state";
import { FileText, Loader2 } from "lucide-react";
import type { CaseDocument } from "@/lib/types";

export function DocumentsManager({
  caseId,
  initialDocuments,
}: {
  caseId: string;
  initialDocuments: CaseDocument[];
}) {
  const router = useRouter();
  const [documents, setDocuments] = useState<CaseDocument[]>(initialDocuments);
  const [pending, setPending] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function uploadFiles(files: File[]) {
    setError(null);
    for (const file of files) {
      setPending((prev) => [...prev, file.name]);
      try {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch(`/api/cases/${caseId}/documents`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `Failed to upload ${file.name}`);
        setDocuments((prev) => [...prev, data.document]);
        // Bust the client router cache so Overview/Timeline reflect this
        // upload immediately on the next navigation instead of a stale snapshot.
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      } finally {
        setPending((prev) => prev.filter((n) => n !== file.name));
      }
    }
  }

  return (
    <div className="space-y-4">
      <UploadDropzone onFiles={uploadFiles} disabled={pending.length > 0} />

      {error && <p className="text-xs text-red-600">{error}</p>}

      {pending.map((name) => (
        <div
          key={name}
          className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm text-gray-500"
        >
          <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          Uploading &amp; indexing {name}…
        </div>
      ))}

      {documents.length === 0 && pending.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No documents yet"
          description="Upload the case's PDFs to build its shared memory — every AI feature will read from this index."
        />
      ) : (
        <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {documents.map((doc) => (
            <DocumentRow key={doc.id} document={doc} />
          ))}
        </div>
      )}
    </div>
  );
}
