"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Command } from "cmdk";
import {
  FolderPlus,
  LayoutDashboard,
  Briefcase,
  FileText,
  ListTree,
  BookOpen,
  PenLine,
  Gavel,
  MessageSquareText,
} from "lucide-react";
import { NewCaseDialog } from "@/components/dashboard/new-case-dialog";
import type { Case } from "@/lib/types";

const OPEN_EVENT = "lawdesk:open-command-palette";

export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export function CommandPalette() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [newCaseOpen, setNewCaseOpen] = useState(false);
  const [cases, setCases] = useState<Case[]>([]);

  const caseIdMatch = pathname.match(/^\/cases\/([^/]+)/);
  const currentCaseId = caseIdMatch?.[1];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpenEvent = () => setOpen(true);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, onOpenEvent);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open && cases.length === 0) {
      fetch("/api/cases")
        .then((res) => res.json())
        .then((data) => setCases(data.cases ?? []));
    }
  }, [open, cases.length]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  return (
    <>
      <Command.Dialog
        open={open}
        onOpenChange={setOpen}
        label="Command Menu"
        overlayClassName="fixed inset-0 z-50 bg-gray-900/40"
        className="fixed left-1/2 top-24 z-50 w-full max-w-lg -translate-x-1/2 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-2xl"
      >
        <Command.Input
          placeholder="Type a command or search…"
          className="w-full border-b border-gray-100 px-4 py-3 text-sm outline-none placeholder:text-gray-400"
        />
        <Command.List className="max-h-80 overflow-y-auto p-2">
          <Command.Empty className="px-3 py-6 text-center text-sm text-gray-400">
            No results found.
          </Command.Empty>

          <Command.Group heading="Actions" className="px-2 py-1 text-xs font-medium text-gray-400 [&_[cmdk-group-items]]:mt-1">
            <Command.Item
              onSelect={() => {
                setOpen(false);
                setNewCaseOpen(true);
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
            >
              <FolderPlus className="h-4 w-4" strokeWidth={1.75} />
              New Case
            </Command.Item>
            <Command.Item
              onSelect={() => go("/")}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
            >
              <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
              Go to Dashboard
            </Command.Item>
            <Command.Item
              onSelect={() => go("/cases")}
              className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
            >
              <Briefcase className="h-4 w-4" strokeWidth={1.75} />
              Go to Cases
            </Command.Item>
          </Command.Group>

          {currentCaseId && (
            <Command.Group heading="This case" className="px-2 py-1 text-xs font-medium text-gray-400 [&_[cmdk-group-items]]:mt-1">
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <MessageSquareText className="h-4 w-4" strokeWidth={1.75} />
                Ask a question
              </Command.Item>
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}/documents`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <FileText className="h-4 w-4" strokeWidth={1.75} />
                Upload Documents
              </Command.Item>
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}/timeline`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <ListTree className="h-4 w-4" strokeWidth={1.75} />
                Generate Timeline
              </Command.Item>
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}/research`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <BookOpen className="h-4 w-4" strokeWidth={1.75} />
                Research
              </Command.Item>
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}/drafting`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <PenLine className="h-4 w-4" strokeWidth={1.75} />
                Draft Document
              </Command.Item>
              <Command.Item
                onSelect={() => go(`/cases/${currentCaseId}/mock-hearing`)}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
              >
                <Gavel className="h-4 w-4" strokeWidth={1.75} />
                Start Mock Hearing
              </Command.Item>
            </Command.Group>
          )}

          {cases.length > 0 && (
            <Command.Group heading="Cases" className="px-2 py-1 text-xs font-medium text-gray-400 [&_[cmdk-group-items]]:mt-1">
              {cases.map((c) => (
                <Command.Item
                  key={c.id}
                  value={`case ${c.title}`}
                  onSelect={() => go(`/cases/${c.id}`)}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-gray-700 aria-selected:bg-blue-50 aria-selected:text-blue-700"
                >
                  <Briefcase className="h-4 w-4" strokeWidth={1.75} />
                  {c.title}
                </Command.Item>
              ))}
            </Command.Group>
          )}
        </Command.List>
      </Command.Dialog>

      <NewCaseDialog open={newCaseOpen} onOpenChange={setNewCaseOpen} />
    </>
  );
}
