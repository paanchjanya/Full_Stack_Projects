"use client";

import React, { useEffect } from "react";
import { Button } from "./Button";

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  className = "",
  ...props
}) {
  // Listen for Escape key to close modal (OWASP/Accessibility)
  useEffect(() => {
    if (!isOpen) return;
    
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className={`modal-content ${className}`}
        onClick={(e) => e.stopPropagation()}
        {...props}
      >
        {/* Modal Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "16px 24px",
            borderBottom: "var(--brutalist-border)",
            backgroundColor: "var(--color-yellow)",
            borderTopLeftRadius: "var(--brutalist-radius)",
            borderTopRightRadius: "var(--brutalist-radius)",
          }}
        >
          <h3 style={{ textTransform: "uppercase" }}>{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: "none",
              border: "none",
              fontFamily: "var(--font-headers)",
              fontSize: "1.2rem",
              fontWeight: "700",
              cursor: "pointer",
              color: "var(--text-primary)",
            }}
          >
            &#x2715;
          </button>
        </div>
        
        {/* Modal Body */}
        <div style={{ padding: "24px" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
