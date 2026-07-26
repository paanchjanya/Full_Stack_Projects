"use client";

import React from "react";

export function Card({ children, className = "", style = {}, ...props }) {
  return (
    <div
      className={`brutalist-card ${className}`}
      style={style}
      {...props}
    >
      {children}
    </div>
  );
}
