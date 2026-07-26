"use client";

import React from "react";
import { Button } from "@/components/ui/Button";

export function Navbar({ user, onLogout, onOpenPalette }) {
  return (
    <nav
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: "var(--navbar-height)",
        backgroundColor: "var(--color-yellow)",
        borderBottom: "var(--brutalist-border)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0 24px",
        zIndex: 900,
      }}
    >
      {/* Brand logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <span style={{ fontSize: "1.8rem" }}>⚡</span>
        <h1
          style={{
            fontSize: "1.5rem",
            textTransform: "uppercase",
            letterSpacing: "-1px",
            margin: 0,
          }}
        >
          Smart Bookmarks
        </h1>
      </div>

      {/* Center Command Palette Hint */}
      <button
        onClick={onOpenPalette}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 16px",
          border: "2px solid #1a1a1a",
          borderRadius: "4px",
          backgroundColor: "var(--bg-secondary)",
          cursor: "pointer",
          boxShadow: "2px 2px 0px #1a1a1a",
          fontFamily: "var(--font-body)",
          fontWeight: "600",
        }}
      >
        <span>🔍 Search commands...</span>
        <kbd
          style={{
            backgroundColor: "var(--bg-primary)",
            padding: "2px 6px",
            border: "1px solid #1a1a1a",
            borderRadius: "3px",
            fontSize: "0.75rem",
          }}
        >
          Ctrl + K
        </kbd>
      </button>

      {/* User profile and logout */}
      {user ? (
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ textAlign: "right", display: "flex", flexDirection: "column" }}>
            <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>{user.name}</span>
            <span style={{ fontSize: "0.75rem", color: "var(--text-secondary)", textTransform: "uppercase" }}>
              {user.provider} account
            </span>
          </div>
          <Button onClick={onLogout} variant="pink" style={{ padding: "8px 16px", fontSize: "0.85rem" }}>
            Sign Out
          </Button>
        </div>
      ) : (
        <div style={{ width: "80px" }} />
      )}
    </nav>
  );
}
