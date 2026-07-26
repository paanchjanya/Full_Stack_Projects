"use client";

import React from "react";

export function Input({
  value,
  onChange,
  type = "text",
  placeholder = "",
  id,
  name,
  required = false,
  disabled = false,
  className = "",
  label,
  ...props
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
      {label && (
        <label
          htmlFor={id}
          style={{
            fontFamily: "var(--font-headers)",
            fontWeight: "700",
            fontSize: "0.9rem",
            textTransform: "uppercase",
          }}
        >
          {label}
        </label>
      )}
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={`brutalist-input ${className}`}
        {...props}
      />
    </div>
  );
}
