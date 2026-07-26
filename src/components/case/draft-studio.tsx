"use client";

import { useEffect, useState } from "react";
import { PenLine, Loader2, Trash2, Save } from "lucide-react";
import { CopyButton } from "@/components/ui/copy-button";
import type { Draft } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";

const QUICK_STARTS = [
  {
    label: "Bail Application",
    request:
      "Draft a bail application for the accused in this case, based on the facts and charges in the uploaded documents.",
  },
  {
    label: "Legal Notice",
    request:
      "Draft a legal notice on behalf of this case's client, based on the facts in the uploaded documents.",
  },
];

export function DraftStudio({ caseId }: { caseId: string }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [groqConfigured, setGroqConfigured] = useState(true);
  const [request, setRequest] = useState("");
  const [title, setTitle] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/cases/${caseId}/drafts`)
      .then((res) => res.json())
      .then((data) => {
        setDrafts(data.drafts ?? []);
        setGroqConfigured(data.groqConfigured ?? true);
      })
      .finally(() => setLoadingHistory(false));
  }, [caseId]);

  async function handleGenerate() {
    const req = request.trim();
    if (!req || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/drafts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ request: req, title }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setDrafts((prev) => [data.draft, ...prev]);
      setExpandedId(data.draft.id);
      setEditedContent(data.draft.content);
      setRequest("");
      setTitle(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setGenerating(false);
    }
  }

  function handleExpand(d: Draft) {
    if (expandedId === d.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(d.id);
    setEditedContent(d.content);
  }

  async function handleSave(id: string) {
    setSaving(true);
    await fetch(`/api/drafts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: editedContent }),
    });
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, content: editedContent } : d)));
    setSaving(false);
  }

  async function handleDelete(id: string) {
    await fetch(`/api/drafts/${id}`, { method: "DELETE" });
    setDrafts((prev) => prev.filter((d) => d.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-800">Draft Studio</h2>
        <p className="mt-0.5 text-xs text-gray-400">
          Generates filings grounded in this case&apos;s documents — review carefully before
          filing; this is a starting draft, not a substitute for your own drafting judgment.
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_STARTS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setRequest(q.request);
                setTitle(q.label);
              }}
              className="rounded-full border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              {q.label}
            </button>
          ))}
        </div>

        <textarea
          value={request}
          onChange={(e) => {
            setRequest(e.target.value);
            setTitle(null);
          }}
          placeholder="Describe what to draft — e.g. 'an application for adjournment citing the client's medical condition'"
          rows={3}
          disabled={!groqConfigured}
          className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50"
        />

        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        {!groqConfigured && (
          <p className="mt-2 rounded bg-amber-50 px-2 py-1.5 text-xs text-amber-700">
            Add GROQ_API_KEY to .env.local to enable AI features.
          </p>
        )}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!groqConfigured || generating || !request.trim()}
            className="flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <PenLine className="h-4 w-4" strokeWidth={1.75} />
            )}
            Generate draft
          </button>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-700">Past Drafts</h3>
        {!loadingHistory && drafts.length === 0 ? (
          <p className="text-xs text-gray-400">No drafts yet — generate one above.</p>
        ) : (
          <div className="space-y-2">
            {drafts.map((d) => (
              <div key={d.id} className="rounded-lg border border-gray-200 bg-white">
                <button
                  type="button"
                  onClick={() => handleExpand(d)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{d.title}</p>
                    <p className="text-xs text-gray-400">{formatRelativeTime(d.createdAt)}</p>
                  </div>
                </button>
                {expandedId === d.id && (
                  <div className="border-t border-gray-100 p-4">
                    <textarea
                      value={editedContent}
                      onChange={(e) => setEditedContent(e.target.value)}
                      rows={16}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 font-mono text-xs leading-relaxed focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <CopyButton text={editedContent} label="Copy" className="mr-auto" />
                      <button
                        type="button"
                        onClick={() => handleDelete(d.id)}
                        className="flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSave(d.id)}
                        disabled={saving}
                        className="flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Save edits
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
