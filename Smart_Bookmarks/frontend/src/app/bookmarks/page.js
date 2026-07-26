"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/utils/api";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { EmptyState } from "@/components/ui/EmptyState";

export default function BookmarksFeed() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  
  // Search parameters
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState(searchParams.get("tag") || "");
  const [selectedDomain, setSelectedDomain] = useState("");
  const [readStatus, setReadStatus] = useState("");
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const [archivedOnly, setArchivedOnly] = useState(false);
  
  // Data lists
  const [bookmarks, setBookmarks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [availableTags, setAvailableTags] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  
  // Interactive UI helpers
  const [expandedNotesId, setExpandedNotesId] = useState(null);
  const [activeNotes, setActiveNotes] = useState("");
  const [deleteDialogId, setDeleteDialogId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const ITEMS_PER_PAGE = 8;

  const fetchFiltersAndBookmarks = async () => {
    setLoading(true);
    try {
      // 1. Fetch tags list for sidebar filter dropdown
      const tagsData = await api.get("/tags");
      setAvailableTags(tagsData);

      // 2. Fetch bookmarks with active filters
      const skip = (currentPage - 1) * ITEMS_PER_PAGE;
      let path = `/bookmarks?skip=${skip}&limit=${ITEMS_PER_PAGE}`;
      
      if (query) path += `&query=${encodeURIComponent(query)}`;
      if (selectedTag) path += `&tags=${encodeURIComponent(selectedTag)}`;
      if (selectedDomain) path += `&domain=${encodeURIComponent(selectedDomain)}`;
      if (readStatus) path += `&read_status=${readStatus}`;
      if (favoriteOnly) path += `&favorite_status=true`;
      
      // Default to non-archived articles unless archivedOnly filter is enabled
      path += `&archived_status=${archivedOnly ? "true" : "false"}`;

      const res = await api.get(path);
      setBookmarks(res.bookmarks || []);
      setTotalCount(res.total || 0);
    } catch (e) {
      showToast(e.message || "Failed to fetch bookmarks.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiltersAndBookmarks();
  }, [currentPage, selectedTag, selectedDomain, readStatus, favoriteOnly, archivedOnly]);

  // Handle text-search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchFiltersAndBookmarks();
  };

  // Toggle Favorite
  const toggleFavorite = async (id, currentVal) => {
    try {
      await api.put(`/bookmarks/${id}`, { favorite_status: !currentVal });
      showToast(!currentVal ? "Added to favorites." : "Removed from favorites.", "success");
      setBookmarks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, favorite_status: !currentVal } : b))
      );
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  // Toggle Archived
  const toggleArchive = async (id, currentVal) => {
    try {
      await api.put(`/bookmarks/${id}`, { archived_status: !currentVal });
      showToast(!currentVal ? "Article archived." : "Article restored.", "success");
      // Refetch page since it changes filter match
      fetchFiltersAndBookmarks();
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  // Change Read Status
  const handleStatusChange = async (id, newStatus) => {
    try {
      const updates = { read_status: newStatus };
      if (newStatus === "read") {
        updates.reading_progress_percentage = 100;
      } else if (newStatus === "unread") {
        updates.reading_progress_percentage = 0;
      }
      
      await api.put(`/bookmarks/${id}`, updates);
      showToast(`Status updated to: ${newStatus}`, "success");
      setBookmarks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...updates } : b))
      );
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  // Save Notes
  const handleSaveNotes = async (id) => {
    try {
      await api.put(`/bookmarks/${id}`, { notes: activeNotes });
      showToast("Private notes saved.", "success");
      setBookmarks((prev) =>
        prev.map((b) => (b.id === id ? { ...b, notes: activeNotes } : b))
      );
      setExpandedNotesId(null);
    } catch (e) {
      showToast(e.message, "error");
    }
  };

  // Delete Bookmark
  const handleDeleteConfirm = async () => {
    if (!deleteDialogId) return;
    setIsDeleting(true);
    try {
      await api.del(`/bookmarks/${deleteDialogId}`);
      showToast("Bookmark permanently deleted.", "success");
      setDeleteDialogId(null);
      fetchFiltersAndBookmarks();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Title */}
      <div>
        <h2 style={{ fontSize: "2rem", textTransform: "uppercase", marginBottom: "4px" }}>
          🔖 Saved Bookmarks
        </h2>
        <p style={{ color: "var(--text-secondary)" }}>
          Browse, filter, and search your collection. Auto-tagging processes URLs instantly.
        </p>
      </div>

      {/* Advanced Filters Card */}
      <Card style={{ backgroundColor: "var(--color-cyan)" }}>
        <form onSubmit={handleSearchSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Row 1: Search Input */}
          <div style={{ display: "flex", gap: "12px" }}>
            <div style={{ flex: 1 }}>
              <Input
                id="search-query"
                placeholder="Search by keywords, title, description, or tags..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ boxShadow: "4px 4px 0px #1a1a1a" }}
              />
            </div>
            <Button type="submit" variant="yellow" style={{ boxShadow: "4px 4px 0px #1a1a1a" }}>
              Search
            </Button>
          </div>

          {/* Row 2: Select Filters */}
          <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
            {/* Tag Filter */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "160px" }}>
              <label htmlFor="filter-tag" style={{ fontFamily: "var(--font-headers)", fontSize: "0.8rem", fontWeight: "700" }}>
                FILTER BY TAG
              </label>
              <select
                id="filter-tag"
                value={selectedTag}
                onChange={(e) => {
                  setSelectedTag(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  padding: "10px",
                  border: "2px solid #1a1a1a",
                  borderRadius: "4px",
                  fontWeight: "600",
                  fontFamily: "var(--font-body)",
                }}
              >
                <option value="">All Tags</option>
                {availableTags.map((t) => (
                  <option key={t.tag} value={t.tag}>
                    #{t.tag} ({t.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Read Status Filter */}
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "160px" }}>
              <label htmlFor="filter-status" style={{ fontFamily: "var(--font-headers)", fontSize: "0.8rem", fontWeight: "700" }}>
                READ STATUS
              </label>
              <select
                id="filter-status"
                value={readStatus}
                onChange={(e) => {
                  setReadStatus(e.target.value);
                  setCurrentPage(1);
                }}
                style={{
                  padding: "10px",
                  border: "2px solid #1a1a1a",
                  borderRadius: "4px",
                  fontWeight: "600",
                  fontFamily: "var(--font-body)",
                }}
              >
                <option value="">All Statuses</option>
                <option value="unread">Unread</option>
                <option value="reading">Reading</option>
                <option value="read">Read</option>
              </select>
            </div>

            {/* Favorite switch */}
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", cursor: "pointer", marginTop: "16px" }}>
              <input
                type="checkbox"
                checked={favoriteOnly}
                onChange={(e) => {
                  setFavoriteOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                style={{ width: "20px", height: "20px", accentColor: "#1a1a1a" }}
              />
              FAVORITES ONLY
            </label>

            {/* Archive switch */}
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "700", cursor: "pointer", marginTop: "16px" }}>
              <input
                type="checkbox"
                checked={archivedOnly}
                onChange={(e) => {
                  setArchivedOnly(e.target.checked);
                  setCurrentPage(1);
                }}
                style={{ width: "20px", height: "20px", accentColor: "#1a1a1a" }}
              />
              ARCHIVED ONLY
            </label>
          </div>
        </form>
      </Card>

      {/* Bookmarks feed listing */}
      {loading ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {[...Array(3)].map((_, i) => (
            <Card key={i}><Skeleton height="120px" /></Card>
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          title="No Reads Match Your Filters"
          description="Try resetting your tag filters, toggling favorites off, or clear your search input keyword to browse all articles."
        >
          <Button
            onClick={() => {
              setQuery("");
              setSelectedTag("");
              setSelectedDomain("");
              setReadStatus("");
              setFavoriteOnly(false);
              setArchivedOnly(false);
            }}
            variant="yellow"
          >
            Clear Filters
          </Button>
        </EmptyState>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {bookmarks.map((item) => (
            <Card
              key={item.id}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                borderLeft:
                  item.scraping_status === "failed"
                    ? "8px solid var(--color-pink)"
                    : item.scraping_status === "pending" || item.scraping_status === "processing"
                    ? "8px solid var(--color-yellow)"
                    : "3px solid var(--border-primary)",
              }}
            >
              {/* Card Header Info */}
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {item.favicon ? (
                    <img
                      src={item.favicon}
                      alt="domain icon"
                      onError={(e) => {
                        e.target.style.display = "none";
                      }}
                      style={{ width: "20px", height: "20px", borderRadius: "3px" }}
                    />
                  ) : (
                    <span>🌐</span>
                  )}
                  <span style={{ fontSize: "0.85rem", fontWeight: "700", color: "var(--text-secondary)" }}>
                    {item.domain_name}
                  </span>
                  {item.author && item.author !== "Unknown" && (
                    <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                      by {item.author}
                    </span>
                  )}
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    • {item.estimated_reading_time} min read ({item.word_count} words)
                  </span>
                </div>
                
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {/* Status update selector */}
                  <select
                    value={item.read_status}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                    style={{
                      padding: "6px 12px",
                      border: "2px solid #1a1a1a",
                      borderRadius: "4px",
                      fontWeight: "700",
                      backgroundColor: "var(--bg-primary)"
                    }}
                  >
                    <option value="unread">Unread</option>
                    <option value="reading">Reading</option>
                    <option value="read">Read</option>
                  </select>

                  <Button
                    onClick={() => toggleFavorite(item.id, item.favorite_status)}
                    style={{ padding: "6px 10px", boxShadow: "none" }}
                    variant={item.favorite_status ? "pink" : "white"}
                  >
                    {item.favorite_status ? "❤️ Fav" : "🤍 Fav"}
                  </Button>

                  <Button
                    onClick={() => toggleArchive(item.id, item.archived_status)}
                    style={{ padding: "6px 10px", boxShadow: "none" }}
                    variant={item.archived_status ? "orange" : "white"}
                  >
                    {item.archived_status ? "📥 Unarchive" : "📦 Archive"}
                  </Button>
                </div>
              </div>

              {/* Title & Body */}
              <div>
                <a
                  href={item.original_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: "none",
                    color: "var(--text-primary)",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "1.4rem",
                      textTransform: "uppercase",
                      lineHeight: "1.2",
                      marginBottom: "8px",
                      textDecoration: "underline"
                    }}
                  >
                    {item.title}
                  </h3>
                </a>
                <p style={{ color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  {item.description}
                </p>
              </div>

              {/* Status processing warnings */}
              {item.scraping_status === "failed" && (
                <div style={{ backgroundColor: "#ffe6e6", border: "2px solid #ff4d4d", padding: "10px", borderRadius: "4px", fontSize: "0.85rem" }}>
                  ⚠️ <strong>Extraction Error:</strong> {item.scraping_error || "Check link configuration or domain safety guidelines."}
                </div>
              )}

              {/* Auto tags & Action menu row */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", borderTop: "1px dashed #1a1a1a", paddingTop: "12px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {item.tags.map((t) => (
                    <Badge key={t} color={t === "processing" || t === "failed" ? "orange" : "yellow"}>
                      #{t}
                    </Badge>
                  ))}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <Button
                    onClick={() => {
                      if (expandedNotesId === item.id) {
                        setExpandedNotesId(null);
                      } else {
                        setExpandedNotesId(item.id);
                        setActiveNotes(item.notes || "");
                      }
                    }}
                    style={{ padding: "8px 14px", fontSize: "0.85rem", boxShadow: "none" }}
                  >
                    📝 Private Notes
                  </Button>
                  
                  <Button
                    onClick={() => setDeleteDialogId(item.id)}
                    variant="pink"
                    style={{ padding: "8px 14px", fontSize: "0.85rem", boxShadow: "none" }}
                  >
                    🗑️ Delete
                  </Button>
                </div>
              </div>

              {/* Expanded Private Notes Area */}
              {expandedNotesId === item.id && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", backgroundColor: "var(--bg-primary)", padding: "16px", borderRadius: "4px", border: "2px solid #1a1a1a" }}>
                  <label htmlFor={`notes-${item.id}`} style={{ fontFamily: "var(--font-headers)", fontSize: "0.85rem", fontWeight: "700" }}>
                    YOUR PRIVATE NOTES
                  </label>
                  <textarea
                    id={`notes-${item.id}`}
                    rows={4}
                    value={activeNotes}
                    onChange={(e) => setActiveNotes(e.target.value)}
                    placeholder="Write insights, takeaways, or research quotes from this read..."
                    style={{
                      padding: "10px",
                      borderRadius: "4px",
                      border: "2px solid #1a1a1a",
                      fontFamily: "var(--font-body)",
                      outline: "none"
                    }}
                  />
                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <Button onClick={() => setExpandedNotesId(null)} variant="white" style={{ padding: "6px 12px", fontSize: "0.8rem", boxShadow: "none" }}>
                      Cancel
                    </Button>
                    <Button onClick={() => handleSaveNotes(item.id)} variant="yellow" style={{ padding: "6px 12px", fontSize: "0.8rem", boxShadow: "none" }}>
                      Save Notes
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}

          {/* Pagination Controllers */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "12px" }}>
            <Button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              variant="white"
            >
              ← Prev
            </Button>
            <span style={{ fontFamily: "var(--font-headers)", fontWeight: "700" }}>
              Page {currentPage} of {totalPages} ({totalCount} total reads)
            </span>
            <Button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              variant="white"
            >
              Next →
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation warning modal for deletes */}
      <ConfirmationDialog
        isOpen={deleteDialogId !== null}
        onClose={() => setDeleteDialogId(null)}
        onConfirm={handleDeleteConfirm}
        title="Confirm Bookmark Deletion"
        message="Are you sure you want to remove this bookmark? This will delete all auto-tags, page text, and private notes permanently."
      />
    </div>
  );
}
