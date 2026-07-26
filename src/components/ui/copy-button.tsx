"use client";

import { useState } from "react";
import clsx from "clsx";
import { Copy, Check } from "lucide-react";

export function CopyButton({
  text,
  label = "Copy",
  variant = "bordered",
  className,
}: {
  text: string;
  label?: string;
  variant?: "bordered" | "ghost";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API unavailable (e.g. non-secure context) — fail quietly.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={clsx(
        "flex items-center gap-1 rounded-md text-xs",
        variant === "bordered"
          ? "border border-gray-300 px-2.5 py-1.5 text-gray-600 hover:bg-gray-50"
          : "px-1.5 py-0.5 text-gray-400 hover:text-gray-700",
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
      ) : (
        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}
