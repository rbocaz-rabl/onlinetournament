import { STATUS_LABELS, STATUS_STYLES } from "@/lib/labels";
import clsx from "clsx";

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        STATUS_STYLES[status] ?? "bg-foreground-muted/10 text-foreground-muted"
      )}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
