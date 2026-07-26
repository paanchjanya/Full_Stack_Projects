"use client";

import React from "react";
import { Card } from "./Card";

export function EmptyState({
  title = "No Bookmarks Saved Yet",
  description = "Paste a URL in the field above to extract metadata and tags automatically.",
  icon = "🔖",
  children
}) {
  return (
    <Card
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "48px 24px",
        textAlign: "center",
        backgroundColor: "var(--bg-secondary)",
        minHeight: "300px"
      }}
    >
      <div style={{ fontSize: "3.5rem", marginBottom: "16px" }}>{icon}</div>
      <h2 style={{ fontSize: "1.8rem", textTransform: "uppercase", marginBottom: "8px" }}>
        {title}
      </h2>
      <p style={{ color: "var(--text-secondary)", maxWidth: "400px", fontSize: "1rem", lineHeight: "1.5", marginBottom: "20px" }}>
        {description}
      </p>
      {children}
    </Card>
  );
}
