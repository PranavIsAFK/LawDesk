"use client";

import { useEffect, useRef, useState } from "react";
import { Gavel, Send, Loader2, ArrowLeft, Trash2, Lightbulb, X } from "lucide-react";
import type { MockHearingFeedback, MockHearingMessage, MockHearingSession } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";
import { ThinkingBubble } from "@/components/case/thinking-bubble";

const HEARING_TYPES = ["Bail Hearing", "Arguments on Charge", "Cross-Examination"];

function averageScore(scores: MockHearingFeedback["scores"]): number {
  const values = Object.values(scores);
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

export function MockHearing({ caseId }: { caseId: string }) {
  const [sessions, setSessions] = useState<MockHearingSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [groqConfigured, setGroqConfigured] = useState(true);
  const [activeSession, setActiveSession] = useState<MockHearingSession | null>(null);
  const [messages, setMessages] = useState<MockHearingMessage[]>([]);
  const [input, setInput] = useState("");
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [ending, setEnding] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<{ suggestion: string; rationale: string } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/cases/${caseId}/mock-hearing`)
      .then((res) => res.json())
      .then((data) => {
        setSessions(data.sessions ?? []);
        setGroqConfigured(data.groqConfigured ?? true);
      })
      .finally(() => setLoadingSessions(false));
  }, [caseId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  // Focus the submission field whenever an active in-progress session is shown,
  // so the lawyer can start typing immediately.
  useEffect(() => {
    if (activeSession && activeSession.status !== "completed") inputRef.current?.focus();
  }, [activeSession]);

  async function handleStart(hearingType: string) {
    if (starting) return;
    setStarting(true);
    setError(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/mock-hearing`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hearingType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setSessions((prev) => [data.session, ...prev]);
      setActiveSession(data.session);
      setMessages(data.messages ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setStarting(false);
    }
  }

  async function handleOpenSession(s: MockHearingSession) {
    setActiveSession(s);
    setError(null);
    setSuggestion(null);
    const res = await fetch(`/api/mock-hearing/${s.id}`);
    const data = await res.json();
    setMessages(data.messages ?? []);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending || !activeSession) return;

    setMessages((prev) => [
      ...prev,
      {
        id: `optimistic-${Date.now()}`,
        sessionId: activeSession.id,
        role: "lawyer",
        speaker: null,
        content,
        createdAt: new Date().toISOString(),
      },
    ]);
    setInput("");
    setSuggestion(null);
    setSending(true);
    setError(null);

    try {
      const res = await fetch(`/api/mock-hearing/${activeSession.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setMessages((prev) => [...prev, data.message]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function handleSuggest() {
    if (!activeSession || suggesting) return;
    setSuggesting(true);
    setError(null);
    try {
      const res = await fetch(`/api/mock-hearing/${activeSession.id}/suggest`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setSuggestion({ suggestion: data.suggestion, rationale: data.rationale });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSuggesting(false);
    }
  }

  function handleUseSuggestion() {
    if (!suggestion) return;
    setInput(suggestion.suggestion);
    setSuggestion(null);
    inputRef.current?.focus();
  }

  async function handleEnd() {
    if (!activeSession || ending) return;
    setEnding(true);
    setError(null);
    try {
      const res = await fetch(`/api/mock-hearing/${activeSession.id}/end`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setActiveSession(data.session);
      setSessions((prev) => prev.map((s) => (s.id === data.session.id ? data.session : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setEnding(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/mock-hearing/${id}`, { method: "DELETE" });
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSession?.id === id) {
      setActiveSession(null);
      setMessages([]);
    }
  }

  if (activeSession) {
    const isCompleted = activeSession.status === "completed";
    const hasLawyerTurn = messages.some((m) => m.role === "lawyer");

    return (
      <div className="flex h-[calc(100vh-8rem)] flex-col rounded-lg border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveSession(null);
                setMessages([]);
              }}
              aria-label="Back to sessions"
              className="text-gray-400 hover:text-gray-700"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <div>
              <h2 className="text-sm font-semibold text-gray-800">{activeSession.hearingType}</h2>
              <p className="text-xs text-gray-400">
                {isCompleted ? "Session completed" : "In progress"}
              </p>
            </div>
          </div>
          {!isCompleted && (
            <button
              type="button"
              onClick={handleEnd}
              disabled={ending || !hasLawyerTurn}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {ending ? "Rating…" : "End & Get Feedback"}
            </button>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((m) => (
            <div key={m.id} className={m.role === "lawyer" ? "flex justify-end" : "flex justify-start"}>
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  m.role === "lawyer" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"
                }`}
              >
                {m.role === "ai" && (
                  <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    {m.speaker}
                  </p>
                )}
                <p className="whitespace-pre-wrap">{m.content}</p>
              </div>
            </div>
          ))}
          {sending && <ThinkingBubble label="The court is responding…" />}
        </div>

        {error && <p className="border-t border-gray-100 px-4 py-2 text-xs text-red-600">{error}</p>}

        {isCompleted && activeSession.feedback ? (
          <div className="border-t border-gray-100 p-4">
            <h3 className="text-sm font-semibold text-gray-800">Feedback</h3>
            <p className="mt-1 text-sm text-gray-600">{activeSession.feedback.summary}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(activeSession.feedback.scores).map(([key, value]) => (
                <div key={key} className="rounded-md bg-gray-50 px-2 py-1.5 text-center">
                  <p className="text-lg font-bold text-gray-900">{value}/10</p>
                  <p className="text-[10px] uppercase tracking-wide text-gray-400">
                    {key.replace(/([A-Z])/g, " $1").trim()}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-emerald-700">Strengths</p>
                <ul className="mt-1 list-inside list-disc text-xs text-gray-600">
                  {activeSession.feedback.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-amber-700">Areas to improve</p>
                <ul className="mt-1 list-inside list-disc text-xs text-gray-600">
                  {activeSession.feedback.weaknesses.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <div className="border-t border-gray-100">
            {suggestion && (
              <div className="mx-3 mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Suggested response
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuggestion(null)}
                    aria-label="Dismiss suggestion"
                    className="text-amber-400 hover:text-amber-700"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
                <p className="whitespace-pre-wrap text-sm text-gray-800">{suggestion.suggestion}</p>
                {suggestion.rationale && (
                  <p className="mt-1.5 text-xs italic text-amber-700">Why: {suggestion.rationale}</p>
                )}
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleUseSuggestion}
                    className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                  >
                    Use this response
                  </button>
                </div>
              </div>
            )}
            <form onSubmit={handleSend} className="flex items-center gap-2 p-3">
              <button
                type="button"
                onClick={handleSuggest}
                disabled={suggesting || sending || !groqConfigured}
                title="Suggest a strong response"
                aria-label="Suggest a strong response"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-amber-300 text-amber-600 hover:bg-amber-50 disabled:opacity-50"
              >
                {suggesting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Lightbulb className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending || !groqConfigured}
                placeholder="Your submission to the court…"
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50"
              />
              <button
                type="submit"
                disabled={sending || !input.trim() || !groqConfigured}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-gray-800">Mock Hearing Simulator</h2>
        <p className="mt-0.5 text-xs text-gray-400">
          Practice against a simulated judge and opposing counsel, grounded in this case&apos;s
          facts, then get rated feedback.
        </p>

        {!groqConfigured && (
          <p className="mt-2 rounded bg-amber-50 px-2 py-1.5 text-xs text-amber-700">
            Add GROQ_API_KEY to .env.local to enable AI features.
          </p>
        )}
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}

        <p className="mt-3 text-xs font-medium text-gray-500">Start a new session:</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {HEARING_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => handleStart(type)}
              disabled={starting || !groqConfigured}
              className="flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              {starting ? (
                <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.75} />
              ) : (
                <Gavel className="h-3 w-3" strokeWidth={1.75} />
              )}
              {type}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-gray-700">Past Sessions</h3>
        {!loadingSessions && sessions.length === 0 ? (
          <p className="text-xs text-gray-400">No sessions yet — start one above.</p>
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
              >
                <button
                  type="button"
                  onClick={() => handleOpenSession(s)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-medium text-gray-900">{s.hearingType}</p>
                  <p className="text-xs text-gray-400">
                    {formatRelativeTime(s.createdAt)} ·{" "}
                    {s.status === "completed"
                      ? s.feedback
                        ? `Overall: ${averageScore(s.feedback.scores)}/10`
                        : "Completed"
                      : "In progress"}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  aria-label="Delete session"
                  className="shrink-0 rounded p-1.5 text-gray-300 hover:bg-gray-100 hover:text-red-500"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
