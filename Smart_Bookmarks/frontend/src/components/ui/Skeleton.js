"use client";

import React from "react";

export function Skeleton({ width = "100%", height = "20px", className = "", style = {}, ...props }) {
  return (
    <div
      className={`skeleton-box ${className}`}
      style={{
        width,
        height,
        ...style
      }}
      {...props}
    />
  );
}
