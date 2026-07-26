import type { ConnectionStatus } from "@/lib/types";

const statusClasses: Record<ConnectionStatus, string> = {
  connecting: "bg-ink-muted",
  open: "bg-accent-primary",
  reconnecting: "bg-accent-warning",
  closed: "bg-ink-muted",
};

export function ConnectionStatusDot({ status }: { status: ConnectionStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary">
      <span
        aria-label={`Connection ${status}`}
        className={`h-3 w-3 border-2 border-ink-primary ${statusClasses[status]}`}
      />
      {status}
    </span>
  );
}
