"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ListTree, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import type { AiResultRow, TimelineEvent } from "@/lib/types";

export function TimelineView({ caseId, hasDocuments }: { caseId: string; hasDocuments: boolean }) {
  const [result, setResult] = useState<AiResultRow<TimelineEvent[]> | null>(null);
  const [stale, setStale] = useState(false);
  const [groqConfigured, setGroqConfigured] = useState(true);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/cases/${caseId}/timeline`);
    const data = await res.json();
    setResult(data.result);
    setStale(data.stale);
    setGroqConfigured(data.groqConfigured);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId]);

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/timeline`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to generate timeline.");
      setResult(data.result);
      setStale(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate timeline.");
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  const hasResult = result?.status === "complete" && result.result;
  const events = hasResult ? result!.result! : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Timeline</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Chronological events extracted from this case&apos;s documents, with sources.
          </p>
        </div>
        {hasDocuments && groqConfigured && (
          <Button onClick={generate} disabled={generating}>
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Generating…
              </>
            ) : hasResult ? (
              <>
                <RefreshCw className="h-4 w-4" /> Regenerate
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Generate Timeline
              </>
            )}
          </Button>
        )}
      </div>

      {!groqConfigured && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
          Add GROQ_API_KEY to .env.local to enable AI features.
        </p>
      )}

      {!hasDocuments && (
        <p className="rounded-md bg-gray-50 px-3 py-2 text-xs text-gray-500">
          Upload and index at least one document before generating a timeline.
        </p>
      )}

      {stale && hasResult && (
        <p className="flex items-center gap-1.5 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-700">
          <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />
          Documents have changed since this timeline was generated — it may be out of date.
        </p>
      )}

      {generating && (
        <p className="flex items-center gap-2 text-xs text-gray-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Reading through this case&apos;s documents — this runs once and is cached.
        </p>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}

      {result?.status === "error" && !error && (
        <p className="text-xs text-red-600">{result.errorMessage}</p>
      )}

      {!hasResult && !generating ? (
        <EmptyState
          icon={ListTree}
          title="No timeline yet"
          description={
            hasDocuments
              ? "Click Generate Timeline to extract chronological events from this case's documents."
              : "Upload documents in the Documents tab, then generate a timeline here."
          }
        />
      ) : (
        events.length > 0 && (
          <ol className="relative space-y-6 border-l border-gray-200 pl-6">
            {events.map((event, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[29px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600" />
                <p className="text-xs font-semibold text-blue-700">{event.date}</p>
                <p className="mt-0.5 text-sm font-medium text-gray-900">{event.title}</p>
                {event.description && (
                  <p className="mt-0.5 text-sm text-gray-600">{event.description}</p>
                )}
                {event.citations.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {event.citations.map((c, j) => (
                      <a
                        key={j}
                        href={`/api/documents/${c.documentId}/file#page=${c.pageNumber}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 hover:bg-gray-200"
                      >
                        {c.documentName} p.{c.pageNumber}
                      </a>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        )
      )}
    </div>
  );
}
