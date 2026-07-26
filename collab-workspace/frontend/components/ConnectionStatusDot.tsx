import React from "react";

interface ConnectionStatusDotProps {
  status: "connecting" | "open" | "reconnecting" | "closed";
}

export const ConnectionStatusDot: React.FC<ConnectionStatusDotProps> = ({ status }) => {
  const config = {
    connecting: {
      color: "bg-accent-warning",
      text: "Connecting",
    },
    open: {
      color: "bg-accent-primary",
      text: "Connected",
    },
    reconnecting: {
      color: "bg-accent-warning animate-pulse",
      text: "Reconnecting",
    },
    closed: {
      color: "bg-accent-danger",
      text: "Disconnected",
    },
  };

  const current = config[status] || config.closed;

  return (
    <div className="flex items-center gap-2 border-2 border-ink-primary bg-bg-panel px-3 py-1 text-xs font-mono font-medium shadow-[2px_2px_0px_0px_var(--color-ink-primary)]">
      <span className={`h-2.5 w-2.5 border border-ink-primary ${current.color}`} />
      <span className="uppercase tracking-wider">{current.text}</span>
    </div>
  );
};
