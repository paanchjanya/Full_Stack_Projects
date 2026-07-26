"use client";

import React from "react";

export function Button({
  children,
  onClick,
  variant = "white",
  type = "button",
  disabled = false,
  className = "",
  ariaLabel,
  ...props
}) {
  // Variant mapping to globals.css color blocks
  const variantClass = {
    white: "",
    yellow: "brutalist-btn-yellow",
    cyan: "brutalist-btn-cyan",
    pink: "brutalist-btn-pink",
    green: "brutalist-btn-green",
    purple: "brutalist-btn-purple",
    orange: "brutalist-btn-orange",
  }[variant] || "";

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`brutalist-btn ${variantClass} ${className}`}
      aria-label={ariaLabel}
      {...props}
    >
      {children}
    </button>
  );
}
