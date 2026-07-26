import React from "react";

interface PresenceAvatarProps {
  userId: string;
  color: string;
}

export const PresenceAvatar: React.FC<PresenceAvatarProps> = ({ userId, color }) => {
  const initial = userId.substring(0, 2).toUpperCase();

  return (
    <div
      style={{ backgroundColor: color }}
      className="flex h-8 w-8 items-center justify-center border-2 border-ink-primary font-display text-xs font-bold text-bg-panel shadow-[1px_1px_0px_0px_var(--color-ink-primary)] select-none cursor-default"
      title={`User: ${userId}`}
    >
      {initial}
    </div>
  );
};
