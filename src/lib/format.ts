import { format, formatDistanceToNow, isValid } from "date-fns";

export function formatHearingDate(iso: string): string {
  const d = new Date(iso);
  if (!isValid(d)) return iso;
  return format(d, "d MMM yyyy, h:mm a");
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (!isValid(d)) return iso;
  return format(d, "d MMM yyyy");
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  if (!isValid(d)) return iso;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
