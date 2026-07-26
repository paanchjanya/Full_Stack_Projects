import React from "react";

interface RemoteCursorProps {
  userId: string;
  x: number;
  y: number;
  color: string;
}

export const RemoteCursor: React.FC<RemoteCursorProps> = ({ userId, x, y, color }) => {
  return (
    <div
      className="absolute pointer-events-none z-50 animate-[fadeIn_200ms_ease-out]"
      style={{
        left: `${x}px`,
        top: `${y}px`,
      }}
    >
      {/* SVG Triangle Arrow */}
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="drop-shadow-[2px_2px_0px_rgba(11,31,26,1)]"
      >
        <path
          d="M1 1V17L6.5 11.5H14.5L1 1Z"
          fill={color}
          stroke="var(--color-ink-primary)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      
      {/* Brutalist Name Tag */}
      <div
        style={{ backgroundColor: color }}
        className="ml-4 -mt-1 px-1.5 py-0.5 border-2 border-ink-primary font-mono text-[9px] font-bold text-bg-panel whitespace-nowrap shadow-[2px_2px_0px_0px_var(--color-ink-primary)]"
      >
        {userId.includes("-") ? userId.split("-")[0] : (userId.length > 8 ? userId.substring(0, 8) + "..." : userId)}
      </div>
    </div>
  );
};
