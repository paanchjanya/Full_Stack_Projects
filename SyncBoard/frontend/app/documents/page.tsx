"use client";

import { Filter, Search, SortAsc } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { CreateBoardCard, DocumentCard } from "@/components/DocumentCard";
import { SyncSidebar } from "@/components/SyncSidebar";
import { useUserId } from "@/lib/hooks/useUserId";
import type { DocumentMeta, DocumentType } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export default function DocumentsPage() {
  const userId = useUserId();
  const [documents, setDocuments] = useState<DocumentMeta[]>([]);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState<"dashboard" | "editor" | "whiteboard" | "archive">("dashboard");
  const [typeFilter, setTypeFilter] = useState<"all" | "note" | "whiteboard" | "project" | "asset" | "document">("all");
  const [sortMode, setSortMode] = useState<"recent" | "title">("recent");
  const [loading, setLoading] = useState(true);

  async function loadDocuments(currentUserId: string) {
    setLoading(true);
    const response = await fetch(
      `${API_BASE}/documents?user_id=${encodeURIComponent(currentUserId)}`,
      { cache: "no-store" },
    );
    if (response.ok) {
      setDocuments(await response.json());
    }
    setLoading(false);
  }

  async function createDocument(type: DocumentType) {
    const response = await fetch(`${API_BASE}/documents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: type === "note" ? "Untitled note" : "Untitled board",
        type,
        doc_type: type === "board" ? "whiteboard" : "note",
        tags: type === "board" ? ["planning"] : ["notes"],
        created_by: userId,
      }),
    });

    if (!response.ok) {
      return;
    }

    const created = await response.json();
    window.location.href = `/documents/${created.doc_id}`;
  }

  async function deleteDocument(docId: string) {
    const response = await fetch(`${API_BASE}/documents/${docId}`, {
      method: "DELETE",
    });

    if (response.ok) {
      setDocuments((current) => current.filter((document) => document.id !== docId));
    }
  }

  useEffect(() => {
    if (userId) {
      void loadDocuments(userId);
    }
  }, [userId]);

  function cycleFilter() {
    const filters = ["all", "note", "whiteboard", "project", "asset", "document"] as const;
    const index = filters.indexOf(typeFilter);
    setTypeFilter(filters[(index + 1) % filters.length]);
  }

  function toggleSort() {
    setSortMode((current) => (current === "recent" ? "title" : "recent"));
  }

  const sectionFilteredDocuments = documents.filter((document) => {
    if (section === "editor") {
      return document.doc_type === "note" || document.doc_type === "document" || document.type === "note";
    }
    if (section === "whiteboard") {
      return document.doc_type === "whiteboard" || document.type === "board";
    }
    if (section === "archive") {
      return false;
    }
    return true;
  });

  const filteredDocuments = sectionFilteredDocuments.filter((document) => {
    const text = [document.title, document.doc_type, ...(document.tags ?? [])]
      .join(" ")
      .toLowerCase();
    const matchesSearch = text.includes(query.toLowerCase());
    const matchesType = typeFilter === "all" || document.doc_type === typeFilter;
    return matchesSearch && matchesType;
  }).sort((left, right) => {
    if (sortMode === "title") {
      return left.title.localeCompare(right.title);
    }
    return new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime();
  });

  const sectionTitle =
    section === "editor"
      ? "Editor"
      : section === "whiteboard"
        ? "Whiteboards"
        : section === "archive"
          ? "Archive"
          : "Your Projects";

  return (
    <main className="flex min-h-screen bg-bg-canvas text-ink-primary">
      <SyncSidebar
        active={section}
        onNavigate={setSection}
        onNewProject={() => void createDocument("board")}
      />
      <section className="flex-1 px-6 py-10 md:px-16">
        <header className="mb-12 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-5xl font-bold leading-none md:text-6xl">
              {sectionTitle}
            </h1>
            <p className="mt-4 text-xl text-ink-secondary">
              {section === "archive"
                ? "Archived documents will appear here."
                : `Welcome back. You have ${sectionFilteredDocuments.length} active item(s) this week.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" onClick={() => void createDocument("note")}>
              New note
            </Button>
            <Button variant="primary" onClick={() => void createDocument("board")}>
              New board
            </Button>
          </div>
        </header>

        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-center">
          <label className="relative w-full md:w-[30rem]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-secondary" size={22} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-14 w-full border-2 border-ink-primary bg-bg-panel pl-12 pr-4 text-lg outline-none focus:shadow-brutalAccent"
              placeholder="Search files, tags, or team members..."
            />
          </label>
          <button
            type="button"
            onClick={cycleFilter}
            className="inline-flex h-14 items-center gap-2 border-2 border-ink-primary bg-bg-panel px-6 font-bold shadow-brutalMd"
            title={`Current filter: ${typeFilter}`}
          >
            <Filter size={18} />
            {typeFilter === "all" ? "Filter" : typeFilter}
          </button>
          <button
            type="button"
            onClick={toggleSort}
            className="inline-flex h-14 items-center gap-2 border-2 border-ink-primary bg-bg-panel px-6 font-bold shadow-brutalMd"
            title={`Sort by ${sortMode}`}
          >
            <SortAsc size={18} />
            {sortMode === "recent" ? "Recent" : "Title"}
          </button>
        </div>

        <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {loading && (
            <div className="border-2 border-ink-primary bg-bg-panel p-5 shadow-brutalSm">
              Loading documents
            </div>
          )}

          {!loading && filteredDocuments.length === 0 && (
            <div className="border-2 border-ink-primary bg-bg-panel p-6 shadow-brutalSm md:col-span-2">
              <h2 className="mb-2 font-display text-3xl font-bold">
                {section === "archive" ? "Archive is empty" : "No documents found"}
              </h2>
              <p className="max-w-xl text-ink-secondary">
                Create a note for text collaboration or a board for sketching.
              </p>
            </div>
          )}

          {filteredDocuments.map((document) => (
            <DocumentCard
              key={document.id}
              document={document}
              onDelete={(docId) => void deleteDocument(docId)}
            />
          ))}
          {!loading && section !== "archive" && <CreateBoardCard onCreate={() => void createDocument("board")} />}
        </section>
      </section>
    </main>
  );
}
