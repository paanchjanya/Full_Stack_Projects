"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/Badge";

export function Sidebar({ tags = [] }) {
  const pathname = usePathname();

  const menuItems = [
    { name: "Dashboard", href: "/", icon: "📊" },
    { name: "All Reads", href: "/bookmarks", icon: "🔖" },
    { name: "Topic Clusters", href: "/clusters", icon: "📁" },
    { name: "Device Audits", href: "/sessions", icon: "🛡️" }
  ];

  return (
    <aside
      style={{
        width: "var(--sidebar-width)",
        backgroundColor: "var(--bg-secondary)",
        borderRight: "var(--brutalist-border)",
        padding: "24px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "32px",
        height: "calc(100vh - var(--navbar-height))",
        position: "fixed",
        top: "var(--navbar-height)",
        left: 0,
        overflowY: "auto",
        zIndex: 800,
      }}
    >
      {/* Navigation menu links */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        <h4
          style={{
            fontSize: "0.8rem",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            marginBottom: "12px",
            letterSpacing: "1px",
          }}
        >
          Navigation
        </h4>
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px",
                borderRadius: "var(--brutalist-radius)",
                textDecoration: "none",
                color: "var(--text-primary)",
                fontWeight: "700",
                fontSize: "1rem",
                border: isActive ? "2px solid var(--border-primary)" : "2px solid transparent",
                backgroundColor: isActive ? "var(--color-cyan)" : "transparent",
                transition: "all 0.1s ease",
              }}
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Extracted Auto-Tags distribution list */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <h4
          style={{
            fontSize: "0.8rem",
            textTransform: "uppercase",
            color: "var(--text-secondary)",
            letterSpacing: "1px",
          }}
        >
          Extracted Topics
        </h4>
        {tags.length === 0 ? (
          <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", padding: "0 4px" }}>
            No topics extracted yet. Paste a link to begin!
          </div>
        ) : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {tags.map((item) => (
              <Link
                key={item.tag}
                href={`/bookmarks?tag=${item.tag}`}
                style={{ textDecoration: "none" }}
              >
                <Badge
                  color={
                    ["yellow", "cyan", "green", "pink", "purple", "orange", "blue"][
                      item.tag.charCodeAt(0) % 7
                    ]
                  }
                  style={{ cursor: "pointer", display: "inline-flex", gap: "4px" }}
                >
                  #{item.tag} <span style={{ opacity: 0.6 }}>({item.count})</span>
                </Badge>
              </Link>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
