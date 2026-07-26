import React from "react";

interface SymbolProps {
  className?: string;
  strokeWidth?: number;
}

export default function IroncladSymbol({ className = "w-6 h-6", strokeWidth = 2 }: SymbolProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Outer structural circle */}
      <circle cx="12" cy="12" r="10" stroke="currentColor" />
      {/* Internal isometric diamond */}
      <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" />
      {/* Coordinate axes */}
      <line x1="12" y1="1" x2="12" y2="23" stroke="currentColor" />
      <line x1="1" y1="12" x2="23" y2="12" stroke="currentColor" strokeDasharray="1 1" />
      {/* Structural grid junctions (Anchor nodes) */}
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="3" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="21" r="1" fill="currentColor" stroke="none" />
      <circle cx="3" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="21" cy="12" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
