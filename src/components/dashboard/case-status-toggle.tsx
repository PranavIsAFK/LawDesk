"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { CheckCircle2, RotateCcw } from "lucide-react";
import type { CaseStatus } from "@/lib/types";

export function CaseStatusToggle({
  caseId,
  status,
}: {
  caseId: string;
  status: CaseStatus;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const nextStatus: CaseStatus = status === "active" ? "solved" : "active";
  const Icon = status === "active" ? CheckCircle2 : RotateCcw;
  const label = status === "active" ? "Mark solved" : "Reopen case";

  function handleClick() {
    startTransition(async () => {
      await fetch(`/api/cases/${caseId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      title={label}
      aria-label={label}
      className={clsx(
        "flex h-7 w-7 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 disabled:opacity-50",
        status === "active" ? "hover:text-emerald-600" : "hover:text-blue-600"
      )}
    >
      <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
    </button>
  );
}
