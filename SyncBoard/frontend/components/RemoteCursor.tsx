import type { Collaborator } from "@/lib/types";

export function RemoteCursor({ collaborator }: { collaborator: Collaborator }) {
  if (!collaborator.cursor) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute z-30 animate-[fadeIn_180ms_linear] transition-none"
      style={{
        transform: `translate(${collaborator.cursor.x}px, ${collaborator.cursor.y}px)`,
      }}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        className="drop-shadow-[2px_2px_0_#0B1F1A]"
        aria-hidden="true"
      >
        <path
          d="M2 2L20 9L12 13L8 21L2 2Z"
          fill={collaborator.color}
          stroke="#0B1F1A"
          strokeWidth="2"
          strokeLinejoin="miter"
        />
      </svg>
      <span
        className="ml-4 -mt-1 block border-2 border-ink-primary px-2 py-0.5 text-xs font-medium text-white shadow-brutalSm"
        style={{ backgroundColor: collaborator.color }}
      >
        {collaborator.user_id.slice(0, 8)}
      </span>
    </div>
  );
}
