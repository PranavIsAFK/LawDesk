"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openCommandPalette } from "@/components/command-palette";
import { NewCaseDialog } from "@/components/dashboard/new-case-dialog";
import { useState } from "react";

export function AppTopBar() {
  const [newCaseOpen, setNewCaseOpen] = useState(false);

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-gray-200 bg-white px-6">
      <button
        onClick={openCommandPalette}
        className="flex h-9 flex-1 max-w-md items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-400 transition-colors hover:border-gray-300 hover:bg-white"
      >
        <Search className="h-4 w-4" strokeWidth={1.75} />
        <span className="flex-1 text-left">Search anything in LawDesk…</span>
        <kbd className="rounded border border-gray-300 bg-white px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
          ⌘K
        </kbd>
      </button>

      <div className="flex-1" />

      <Button onClick={() => setNewCaseOpen(true)}>+ New Case</Button>

      <NewCaseDialog open={newCaseOpen} onOpenChange={setNewCaseOpen} />
    </header>
  );
}
