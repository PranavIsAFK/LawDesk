"use client";

import { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import clsx from "clsx";

export function UploadDropzone({
  onFiles,
  disabled,
}: {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handleFiles(fileList: FileList | null) {
    if (!fileList) return;
    const files = Array.from(fileList).filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (files.length > 0) onFiles(files);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      onClick={() => !disabled && inputRef.current?.click()}
      className={clsx(
        "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors",
        disabled && "cursor-not-allowed opacity-60",
        dragging ? "border-blue-400 bg-blue-50" : "border-gray-200 bg-white hover:border-gray-300"
      )}
    >
      <UploadCloud className="mb-2 h-6 w-6 text-gray-400" strokeWidth={1.5} />
      <p className="text-sm font-medium text-gray-700">
        Drop PDFs here, or click to browse
      </p>
      <p className="mt-1 text-xs text-gray-400">
        Documents are parsed and indexed once — every AI feature reuses this index.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        multiple
        disabled={disabled}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
    </div>
  );
}
