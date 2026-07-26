"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/utils/api";

export function CommandPalette({ isOpen, onClose }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  const actions = [
    { name: "🔍 View All Bookmarks", shortcut: "Alt + B", action: () => router.push("/bookmarks") },
    { name: "📁 View Topic Clusters", shortcut: "Alt + T", action: () => router.push("/clusters") },
    { name: "🛡️ Manage Active Devices & Sessions", shortcut: "Alt + S", action: () => router.push("/sessions") },
    { name: "➕ Quick Save URL", shortcut: "Alt + N", action: () => {
      const input = document.getElementById("bookmark-url-input");
      if (input) input.focus();
      onClose();
    }},
    { name: "🚪 Revoke Sessions & Sign Out", shortcut: "Esc", action: () => {
      api.post("/auth/logout").then(() => router.push("/login"));
      onClose();
    }}
  ];

  const filteredActions = actions.filter((act) =>
    act.name.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredActions.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredActions.length) % filteredActions.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredActions[selectedIndex]) {
          filteredActions[selectedIndex].action();
        }
      } else if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, filteredActions, selectedIndex, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(26, 26, 26, 0.4)",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        paddingTop: "10vh",
        zIndex: 9999,
        backdropFilter: "blur(2px)",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "90%",
          maxWidth: "600px",
          backgroundColor: "var(--bg-secondary)",
          border: "var(--brutalist-border)",
          boxShadow: "8px 8px 0px var(--shadow-primary)",
          borderRadius: "var(--brutalist-radius)",
          overflow: "hidden",
          animation: "modalPop 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
        }}
      >
        {/* Search header */}
        <div style={{ padding: "16px", borderBottom: "var(--brutalist-border)", backgroundColor: "var(--color-yellow)" }}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or page name..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            style={{
              width: "100%",
              padding: "10px",
              fontFamily: "var(--font-body)",
              fontSize: "1.1rem",
              border: "2px solid #1a1a1a",
              boxShadow: "3px 3px 0px #1a1a1a",
              outline: "none",
              borderRadius: "4px"
            }}
          />
        </div>

        {/* Action list */}
        <div style={{ maxHeight: "300px", overflowY: "auto", padding: "8px" }}>
          {filteredActions.length === 0 ? (
            <div style={{ padding: "16px", textAlign: "center", color: "var(--text-secondary)" }}>
              No matching actions found.
            </div>
          ) : (
            filteredActions.map((act, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={act.name}
                  onClick={act.action}
                  onMouseEnter={() => setSelectedIndex(index)}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 16px",
                    cursor: "pointer",
                    borderRadius: "4px",
                    border: isSelected ? "2px solid var(--border-primary)" : "2px solid transparent",
                    backgroundColor: isSelected ? "var(--color-cyan)" : "transparent",
                    color: "var(--text-primary)",
                    fontWeight: "600",
                    transition: "all 0.1s ease"
                  }}
                >
                  <span>{act.name}</span>
                  <kbd
                    style={{
                      fontFamily: "var(--font-headers)",
                      fontSize: "0.75rem",
                      backgroundColor: isSelected ? "rgba(255,255,255,0.6)" : "var(--bg-primary)",
                      border: "1px solid #1a1a1a",
                      padding: "2px 6px",
                      borderRadius: "3px",
                      boxShadow: "1px 1px 0px #1a1a1a"
                    }}
                  >
                    {act.shortcut}
                  </kbd>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: "8px 16px",
            borderTop: "var(--brutalist-border)",
            backgroundColor: "var(--bg-primary)",
            fontSize: "0.8rem",
            color: "var(--text-secondary)",
            display: "flex",
            justifyContent: "space-between"
          }}
        >
          <span>Use ↑↓ arrows to navigate, Enter to select</span>
          <span>Esc to exit</span>
        </div>
      </div>
    </div>
  );
}
