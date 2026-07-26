"use client";

import { useState } from "react";
import clsx from "clsx";
import { Plus, Trash2 } from "lucide-react";
import { GlassPopup } from "@/components/ui/glass-popup";
import { formatShortDate } from "@/lib/format";
import type { Task, TaskPriority } from "@/lib/types";

type TaskWithCase = Task & { caseTitle: string | null };

const PRIORITY_DOT: Record<TaskPriority, string> = {
  high: "bg-red-500",
  normal: "bg-blue-500",
  low: "bg-gray-300",
};

function TaskMeta({ task }: { task: TaskWithCase }) {
  if (!task.dueDate && !task.caseTitle) return null;
  return (
    <p className="truncate text-xs text-gray-400">
      {task.dueDate ? formatShortDate(task.dueDate) : null}
      {task.dueDate && task.caseTitle ? " · " : null}
      {task.caseTitle}
    </p>
  );
}

export function NoticeBoard({ initialTasks }: { initialTasks: TaskWithCase[] }) {
  const [previewTasks, setPreviewTasks] = useState(initialTasks);
  const [open, setOpen] = useState(false);
  const [allTasks, setAllTasks] = useState<TaskWithCase[] | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>("normal");
  const [saving, setSaving] = useState(false);

  async function refreshLists() {
    const res = await fetch("/api/tasks");
    const data = (await res.json()) as { tasks: TaskWithCase[] };
    setAllTasks(data.tasks);
    setPreviewTasks(data.tasks.filter((t) => !t.done).slice(0, 5));
  }

  async function openPopup() {
    setOpen(true);
    await refreshLists();
  }

  async function handleAdd() {
    if (!newTitle.trim()) return;
    setSaving(true);
    await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle.trim(),
        dueDate: newDueDate ? new Date(newDueDate).toISOString() : null,
        priority: newPriority,
      }),
    });
    setNewTitle("");
    setNewDueDate("");
    setNewPriority("normal");
    setSaving(false);
    await refreshLists();
  }

  async function handleToggle(task: TaskWithCase) {
    await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: !task.done }),
    });
    await refreshLists();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    await refreshLists();
  }

  return (
    <>
      <div className="space-y-2">
        {previewTasks.length === 0 ? (
          <p className="text-xs text-gray-400">No open items. Nice and clear.</p>
        ) : (
          previewTasks.map((t) => (
            <div key={t.id} className="flex items-start gap-2">
              <span
                className={clsx(
                  "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
                  PRIORITY_DOT[t.priority]
                )}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-gray-900">{t.title}</p>
                <TaskMeta task={t} />
              </div>
            </div>
          ))
        )}
        <button
          type="button"
          onClick={openPopup}
          className="mt-1 text-xs font-medium text-blue-600 hover:underline"
        >
          View all →
        </button>
      </div>

      {open && (
        <GlassPopup title="Notice Board" onClose={() => setOpen(false)}>
          <div className="mb-4 space-y-2 rounded-lg border border-gray-200/70 bg-white/60 p-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add a reminder…"
              className="w-full rounded border border-gray-300 bg-white px-2 py-1.5 text-xs"
            />
            <div className="flex gap-2">
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="flex-1 rounded border border-gray-300 bg-white px-2 py-1.5 text-xs"
              />
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="rounded border border-gray-300 bg-white px-2 py-1.5 text-xs"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
              <button
                type="button"
                onClick={handleAdd}
                disabled={saving || !newTitle.trim()}
                className="flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1.5 text-xs text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Plus className="h-3 w-3" strokeWidth={2} />
                Add
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {(allTasks ?? []).length === 0 ? (
              <p className="text-xs text-gray-400">No items yet.</p>
            ) : (
              (allTasks ?? []).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/60"
                >
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => handleToggle(t)}
                    className="h-3.5 w-3.5 shrink-0 accent-blue-600"
                  />
                  <span
                    className={clsx(
                      "h-1.5 w-1.5 shrink-0 rounded-full",
                      PRIORITY_DOT[t.priority]
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={clsx(
                        "truncate text-xs font-medium",
                        t.done ? "text-gray-400 line-through" : "text-gray-900"
                      )}
                    >
                      {t.title}
                    </p>
                    <TaskMeta task={t} />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    aria-label="Delete task"
                    className="shrink-0 rounded p-1 text-gray-300 hover:bg-gray-100 hover:text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              ))
            )}
          </div>
        </GlassPopup>
      )}
    </>
  );
}
