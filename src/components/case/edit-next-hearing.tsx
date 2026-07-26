"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Check, X } from "lucide-react";
import { formatHearingDate } from "@/lib/format";

function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function EditNextHearing({
  caseId,
  nextHearingAt,
  nextHearingLocation,
}: {
  caseId: string;
  nextHearingAt: string | null;
  nextHearingLocation: string | null;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dateValue, setDateValue] = useState(
    nextHearingAt ? toLocalInputValue(nextHearingAt) : ""
  );
  const [locationValue, setLocationValue] = useState(nextHearingLocation ?? "");

  async function handleSave() {
    setSaving(true);
    await fetch(`/api/cases/${caseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nextHearingAt: dateValue ? new Date(dateValue).toISOString() : null,
        nextHearingLocation: locationValue.trim() || null,
      }),
    });
    setSaving(false);
    setEditing(false);
    router.refresh();
  }

  if (!editing) {
    return (
      <div className="group flex items-center gap-1.5">
        <span>{nextHearingAt ? formatHearingDate(nextHearingAt) : "—"}</span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label="Edit next hearing"
          className="text-gray-300 opacity-0 transition-opacity hover:text-gray-600 group-hover:opacity-100"
        >
          <Pencil className="h-3 w-3" strokeWidth={1.75} />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <input
        type="datetime-local"
        value={dateValue}
        onChange={(e) => setDateValue(e.target.value)}
        className="w-full rounded border border-gray-300 px-1.5 py-1 text-xs"
      />
      <input
        type="text"
        value={locationValue}
        onChange={(e) => setLocationValue(e.target.value)}
        placeholder="Location"
        className="w-full rounded border border-gray-300 px-1.5 py-1 text-xs"
      />
      <div className="flex gap-1">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1 rounded bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
        >
          <Check className="h-3 w-3" strokeWidth={1.75} />
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          disabled={saving}
          className="flex items-center gap-1 rounded border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50"
        >
          <X className="h-3 w-3" strokeWidth={1.75} />
          Cancel
        </button>
      </div>
    </div>
  );
}
