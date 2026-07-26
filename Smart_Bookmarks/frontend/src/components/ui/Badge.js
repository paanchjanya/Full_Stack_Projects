"use client";

import React from "react";

export function Badge({ children, color = "yellow", className = "", ...props }) {
  const colorClass = {
    yellow: "brutalist-badge-yellow",
    cyan: "brutalist-badge-cyan",
    green: "brutalist-badge-green",
    pink: "brutalist-badge-pink",
    purple: "brutalist-badge-purple",
    orange: "brutalist-badge-orange",
    blue: "brutalist-badge-blue",
  }[color] || "brutalist-badge-yellow";

  return (
    <span className={`brutalist-badge ${colorClass} ${className}`} {...props}>
      {children}
    </span>
  );
}
