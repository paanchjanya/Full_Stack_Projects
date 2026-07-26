import type { Collaborator } from "@/lib/types";

export function PresenceAvatar({
  collaborator,
  index,
}: {
  collaborator: Collaborator;
  index: number;
}) {
  return (
    <div
      className="-ml-2 grid h-8 w-8 place-items-center border-2 border-ink-primary text-xs font-medium text-white shadow-brutalSm first:ml-0"
      style={{ backgroundColor: collaborator.color, zIndex: 20 - index }}
      title={collaborator.user_id}
    >
      {collaborator.user_id.slice(0, 2).toUpperCase()}
    </div>
  );
}
