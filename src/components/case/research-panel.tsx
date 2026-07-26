"use client";

import { useEffect, useRef, useState } from "react";
import { Send, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThinkingBubble } from "@/components/case/thinking-bubble";
import { CopyButton } from "@/components/ui/copy-button";
import type { ResearchMessage } from "@/lib/types";

export function ResearchPanel({ caseId }: { caseId: string }) {
  const [messages, setMessages] = useState<ResearchMessage[]>([]);
  const [groqConfigured, setGroqConfigured] = useState(true);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch(`/api/cases/${caseId}/research`)
      .then((res) => res.json())
      .then((data) => {
        setMessages(data.messages ?? []);
        setGroqConfigured(data.groqConfigured ?? true);
      })
      .finally(() => setLoadingHistory(false));
  }, [caseId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `optimistic-${Date.now()}`,
        caseId,
        role: "user",
        content: q,
        citations: [],
        createdAt: new Date().toISOString(),
      },
    ]);
    setQuestion("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/cases/${caseId}/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setMessages((prev) => [...prev, data.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  const disabled = !groqConfigured;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-800">Legal Research</h2>
        <p className="text-xs text-gray-400">
          Cites IPC/CrPC/Evidence Act alongside BNS/BNSS/BSA equivalents, and this case&apos;s
          documents when relevant — verify citations against the bare act before relying on them.
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {!loadingHistory && messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <BookOpen className="mb-2 h-6 w-6 text-gray-300" strokeWidth={1.5} />
            <p className="text-sm text-gray-400">
              Ask a research question — general Indian law, or specific to this case&apos;s
              documents.
            </p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                m.role === "user" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-black/10 pt-2">
                  {m.citations.map((c, i) => (
                    <a
                      key={i}
                      href={`/api/documents/${c.documentId}/file#page=${c.pageNumber}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] font-medium text-gray-600 hover:bg-white"
                    >
                      {c.documentName} p.{c.pageNumber}
                    </a>
                  ))}
                </div>
              )}
              {m.role === "assistant" && (
                <div className="mt-1.5 flex justify-end">
                  <CopyButton text={m.content} variant="ghost" label="" />
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && <ThinkingBubble />}
      </div>

      {error && <p className="border-t border-gray-100 px-4 py-2 text-xs text-red-600">{error}</p>}
      {!groqConfigured && (
        <p className="border-t border-gray-100 bg-amber-50 px-4 py-2 text-xs text-amber-700">
          Add GROQ_API_KEY to .env.local to enable AI features.
        </p>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-gray-100 p-3">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={disabled || loading}
          placeholder="Ask a legal research question…"
          className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400"
        />
        <Button type="submit" disabled={disabled || loading || !question.trim()} size="md">
          <Send className="h-4 w-4" strokeWidth={1.75} />
        </Button>
      </form>
    </div>
  );
}
