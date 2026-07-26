"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import type { CaseType } from "@/lib/types";

const CASE_TYPES: CaseType[] = ["Criminal", "Civil", "Family", "Corporate", "Other"];

export function NewCaseDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [court, setCourt] = useState("");
  const [caseType, setCaseType] = useState<CaseType>("Criminal");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    onOpenChange(false);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Case title is required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/cases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), court: court.trim() || null, caseType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to create case.");
      setTitle("");
      setCourt("");
      setCaseType("Criminal");
      onOpenChange(false);
      router.push(`/cases/${data.case.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create case.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="New Case">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Case title
          </label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="State vs. Rajesh Kumar"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">
            Court <span className="text-gray-400">(optional)</span>
          </label>
          <input
            value={court}
            onChange={(e) => setCourt(e.target.value)}
            placeholder="Sessions Court, Delhi"
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600">Case type</label>
          <div className="flex flex-wrap gap-1.5">
            {CASE_TYPES.map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setCaseType(t)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  caseType === t
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Creating…" : "Create case"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
