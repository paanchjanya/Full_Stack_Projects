"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/utils/api";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";

export default function Dashboard() {
  const { showToast } = useToast();
  const [url, setUrl] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [recentBookmarks, setRecentBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchDashboardData = async () => {
    try {
      // 1. Fetch dashboard stats & charts
      const analyticsData = await api.get("/analytics/dashboard");
      setAnalytics(analyticsData);

      // 2. Fetch 3 most recent bookmarks
      const searchData = await api.get("/bookmarks?limit=3");
      setRecentBookmarks(searchData.bookmarks || []);
    } catch (e) {
      showToast(e.message || "Failed to load dashboard data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleSaveUrl = async (e) => {
    e.preventDefault();
    if (!url) return;

    setSaving(true);
    showToast("Normalizing link and starting background scrape...", "info");

    try {
      await api.post("/bookmarks", { url });
      showToast("Link added! Scraper job queued successfully in background.", "success");
      setUrl("");
      // Re-fetch to reflect new stats
      await fetchDashboardData();
    } catch (err) {
      showToast(err.message || "Failed to save URL.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !analytics) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <h2 style={{ fontSize: "2rem", textTransform: "uppercase" }}>⚡ Your Dashboard</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
          {[...Array(5)].map((_, i) => (
            <Card key={i}><Skeleton height="70px" /></Card>
          ))}
        </div>
        <Card><Skeleton height="150px" /></Card>
      </div>
    );
  }

  const { stats, common_tags, common_domains, timeline } = analytics;

  // Max value in timeline for scaling the SVG/HTML bars
  const maxDayCount = Math.max(...timeline.map((d) => d.count), 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "32px" }}>
      {/* Page Title */}
      <div>
        <h2 style={{ fontSize: "2rem", textTransform: "uppercase", marginBottom: "4px" }}>
          ⚡ Welcome back
        </h2>
        <p style={{ color: "var(--text-secondary)" }}>
          Never manually sort. The app automatically scrapes, tags, and groups your reads by topic.
        </p>
      </div>

      {/* Prominent URL Add Form */}
      <Card style={{ backgroundColor: "var(--color-cyan)" }}>
        <form onSubmit={handleSaveUrl} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h3 style={{ textTransform: "uppercase", fontSize: "1.1rem", margin: 0 }}>
            📥 Save New Article / Link
          </h3>
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "280px" }}>
              <Input
                id="bookmark-url-input"
                type="url"
                placeholder="https://example.com/some-interesting-article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                disabled={saving}
                style={{ width: "100%", boxShadow: "4px 4px 0px #1a1a1a" }}
              />
            </div>
            <Button
              type="submit"
              disabled={saving}
              variant="yellow"
              style={{ padding: "14px 28px", boxShadow: "4px 4px 0px #1a1a1a" }}
            >
              {saving ? "Scraping..." : "Analyze & Save"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Statistics Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px" }}>
        <Card style={{ backgroundColor: "var(--bg-secondary)" }}>
          <div style={{ fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700" }}>Total Reads</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "700", marginTop: "8px" }}>{stats.total_bookmarks}</div>
        </Card>
        <Card style={{ backgroundColor: "var(--color-yellow)" }}>
          <div style={{ fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700" }}>Added Today</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "700", marginTop: "8px" }}>{stats.added_today}</div>
        </Card>
        <Card style={{ backgroundColor: "var(--color-green)" }}>
          <div style={{ fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700" }}>Unread</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "700", marginTop: "8px" }}>{stats.unread_articles}</div>
        </Card>
        <Card style={{ backgroundColor: "var(--color-pink)", color: "var(--color-white)" }}>
          <div style={{ fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700" }}>Favorites</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "700", marginTop: "8px" }}>{stats.favorite_articles}</div>
        </Card>
        <Card style={{ backgroundColor: "var(--color-blue)", color: "var(--color-white)" }}>
          <div style={{ fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700" }}>Archived</div>
          <div style={{ fontSize: "2.5rem", fontWeight: "700", marginTop: "8px" }}>{stats.archived_articles}</div>
        </Card>
      </div>

      {/* Activity Timeline and Charts Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
        {/* Weekly activity bar chart */}
        <Card style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h3 style={{ textTransform: "uppercase" }}>📈 Weekly Usage Timeline</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", height: "100%", justifyContent: "space-between" }}>
            {timeline.map((day) => {
              const percentage = (day.count / maxDayCount) * 100;
              return (
                <div key={day.date} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div style={{ width: "90px", fontSize: "0.85rem", fontWeight: "600" }}>
                    {day.date.substring(5)}
                  </div>
                  <div style={{ flex: 1, backgroundColor: "var(--bg-primary)", height: "24px", border: "2px solid #1a1a1a", borderRadius: "3px", overflow: "hidden" }}>
                    <div
                      style={{
                        backgroundColor: "var(--color-purple)",
                        width: `${percentage}%`,
                        height: "100%",
                        transition: "width 0.5s ease"
                      }}
                    />
                  </div>
                  <div style={{ width: "30px", textAlign: "right", fontWeight: "700" }}>
                    {day.count}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Top Domains and Tags */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <Card>
            <h3 style={{ textTransform: "uppercase", marginBottom: "16px" }}>🌐 Top Bookmarked Domains</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {common_domains.length === 0 ? (
                <div style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>No domain data available.</div>
              ) : (
                common_domains.map((dom) => (
                  <div key={dom.domain} style={{ display: "flex", justifyContent: "space-between", padding: "8px", borderBottom: "1px dashed #1a1a1a" }}>
                    <span style={{ fontWeight: "600" }}>{dom.domain}</span>
                    <Badge color="cyan">{dom.count} reads</Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Recently Saved Bookmark Cards */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <h3 style={{ textTransform: "uppercase" }}>⏱️ Recently Added Articles</h3>
          <Link href="/bookmarks" style={{ fontWeight: "700", textDecoration: "underline", color: "var(--text-primary)" }}>
            View All Reads →
          </Link>
        </div>
        
        {recentBookmarks.length === 0 ? (
          <Card style={{ textAlign: "center", padding: "32px" }}>
            <p style={{ color: "var(--text-secondary)" }}>No bookmarks logged yet. Save your first link above!</p>
          </Card>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
            {recentBookmarks.map((book) => (
              <Card
                key={book.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)", fontWeight: "600" }}>
                      {book.domain_name}
                    </span>
                    <Badge color={book.read_status === "unread" ? "green" : "white"}>
                      {book.read_status}
                    </Badge>
                  </div>
                  
                  <h4 style={{ fontSize: "1.1rem", textTransform: "uppercase", marginBottom: "8px", lineHeight: "1.2" }}>
                    {book.title}
                  </h4>
                  
                  <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", display: "-webkit-box", WebkitLineClamp: "3", WebkitBoxOrient: "vertical", overflow: "hidden", lineHeight: "1.4" }}>
                    {book.description}
                  </p>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "8px" }}>
                  {book.tags.slice(0, 3).map((t) => (
                    <Badge key={t} color="yellow">#{t}</Badge>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
