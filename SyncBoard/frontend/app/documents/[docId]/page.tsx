"use client";

import { Bell, Plus, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/Button";
import { ConnectionStatusDot } from "@/components/ConnectionStatusDot";
import { NoteBlock } from "@/components/NoteBlock";
import { PresenceAvatar } from "@/components/PresenceAvatar";
import { ShareModal } from "@/components/ShareModal";
import { WhiteboardCanvas } from "@/components/WhiteboardCanvas";
import { useDocSync } from "@/lib/hooks/useDocSync";
import { useUserId } from "@/lib/hooks/useUserId";
import type { DocumentMeta } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

export default function DocumentPage({
  params,
}: {
  params: { docId: string };
}) {
  const userId = useUserId();
  const [document, setDocument] = useState<DocumentMeta | null>(null);
  const [title, setTitle] = useState("");
  const [titleStatus, setTitleStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const [activeView, setActiveView] = useState<"editor" | "whiteboard">("editor");
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { state, sendOperation, connectionStatus, collaborators } = useDocSync(
    params.docId,
    userId,
  );

  const blocks = useMemo(
    () => Object.values(state.blocks).sort((a, b) => a.order - b.order),
    [state.blocks],
  );

  useEffect(() => {
    async function loadDocument() {
      const response = await fetch(`${API_BASE}/documents/${params.docId}`, {
        cache: "no-store",
      });
      if (response.ok) {
        const loaded = (await response.json()) as DocumentMeta;
        setDocument(loaded);
        setTitle(loaded.title);
        setActiveView(loaded.type === "board" ? "whiteboard" : "editor");
      }
    }

    void loadDocument();
  }, [params.docId]);

  async function saveTitle(nextTitle = title) {
    const trimmedTitle = nextTitle.trim();
    if (!trimmedTitle || trimmedTitle === document?.title) {
      return;
    }

    setTitleStatus("saving");
    const response = await fetch(`${API_BASE}/documents/${params.docId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: trimmedTitle }),
    });

    if (!response.ok) {
      setTitleStatus("error");
      return;
    }

    const updated = (await response.json()) as DocumentMeta;
    setDocument(updated);
    setTitle(updated.title);
    setTitleStatus("saved");
    window.setTimeout(() => setTitleStatus("idle"), 1500);
  }

  function addBlock() {
    sendOperation({
      op_type: "insert",
      payload: {
        id: crypto.randomUUID(),
        content: "",
        order: blocks.length,
        color: "#0E7C66",
      },
    });
  }

  if (!document || !userId) {
    return (
      <main className="grid min-h-screen place-items-center bg-bg-canvas p-6">
        <div className="border-2 border-ink-primary bg-bg-panel p-6 shadow-brutalSm">
          Loading workspace
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-bg-canvas text-ink-primary">
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-4 border-b-2 border-ink-primary bg-bg-panel px-5 py-4 shadow-[0_4px_0_#0B1F1A] md:px-16">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-6">
          <Link href="/documents" className="font-display text-2xl font-bold text-accent-primary">
            SyncBoard
          </Link>
          <span className="font-display text-2xl font-bold text-ink-secondary">/</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={() => void saveTitle()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.currentTarget.blur();
              }
            }}
            className="min-w-56 border-2 border-transparent bg-transparent font-display text-2xl font-bold outline-none focus:border-accent-secondary focus:bg-bg-inset focus:px-2"
            aria-label="Document title"
          />
          <span
            className={[
              "h-3 w-3 border-2 border-ink-primary",
              titleStatus === "saving" ? "bg-accent-warning" : titleStatus === "error" ? "bg-accent-danger" : "bg-accent-secondary",
            ].join(" ")}
            title={titleStatus === "saving" ? "Saving" : titleStatus === "error" ? "Save failed" : "Synced"}
          />
          {titleStatus !== "idle" && (
            <span className="border-2 border-ink-primary bg-bg-inset px-2 py-1 text-xs font-medium text-ink-secondary">
              {titleStatus === "saving" ? "Saving" : titleStatus === "saved" ? "Saved" : "Save failed"}
            </span>
          )}
          <nav className="flex items-center gap-6 text-sm font-bold">
            <Link href="/documents" className="text-ink-secondary hover:text-accent-primary">
              Documents
            </Link>
            <button
              type="button"
              onClick={() => setActiveView("editor")}
              className={activeView === "editor" ? "border-b-2 border-accent-secondary text-accent-secondary" : "text-ink-secondary"}
            >
              Editor
            </button>
            <button
              type="button"
              onClick={() => setActiveView("whiteboard")}
              className={activeView === "whiteboard" ? "border-b-2 border-accent-secondary text-accent-secondary" : "text-ink-secondary"}
            >
              Whiteboard
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <ConnectionStatusDot status={connectionStatus} />
          <div className="flex pl-2">
            {Object.values(collaborators).map((collaborator, index) => (
              <PresenceAvatar
                key={collaborator.user_id}
                collaborator={collaborator}
                index={index}
              />
            ))}
          </div>
          <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => {
              setNoticeOpen((current) => !current);
              setSettingsOpen(false);
            }}
            className="grid h-10 w-10 place-items-center hover:bg-bg-inset"
          >
            <Bell size={20} />
          </button>
          {noticeOpen && (
            <div className="absolute right-0 top-12 z-50 w-72 border-2 border-ink-primary bg-bg-panel p-4 shadow-brutalMd">
              <h3 className="font-display text-lg font-bold">Notifications</h3>
              <p className="mt-2 text-sm text-ink-secondary">No unread notifications.</p>
              <p className="mt-3 border-t-2 border-bg-inset pt-3 text-sm text-ink-secondary">
                Connection is {connectionStatus}.
              </p>
            </div>
          )}
          </div>
          <div className="relative">
          <button
            type="button"
            aria-label="Settings"
            onClick={() => {
              setSettingsOpen((current) => !current);
              setNoticeOpen(false);
            }}
            className="grid h-10 w-10 place-items-center hover:bg-bg-inset"
          >
            <Settings size={20} />
          </button>
          {settingsOpen && (
            <div className="absolute right-0 top-12 z-50 w-72 border-2 border-ink-primary bg-bg-panel p-4 shadow-brutalMd">
              <h3 className="font-display text-lg font-bold">Workspace settings</h3>
              <label className="mt-3 flex items-center justify-between gap-3 text-sm">
                Compact toolbar
                <input type="checkbox" className="h-5 w-5 accent-accent-primary" />
              </label>
              <label className="mt-3 flex items-center justify-between gap-3 text-sm">
                Show collaborator cursors
                <input type="checkbox" defaultChecked className="h-5 w-5 accent-accent-primary" />
              </label>
            </div>
          )}
          </div>
          <Button variant="primary" onClick={() => setShareOpen(true)}>
            Share
          </Button>
        </div>
      </header>

      {activeView === "whiteboard" ? (
        <WhiteboardCanvas
          docId={params.docId}
          state={state}
          collaborators={collaborators}
          sendOperation={sendOperation}
        />
      ) : (
        <section className="min-h-[calc(100vh-82px)] bg-bg-panel px-5 py-16">
          <div className="mx-auto max-w-4xl">
            <div className="mb-12 border-b-2 border-ink-muted/50 pb-8">
              <span className="mb-4 inline-block border border-ink-primary bg-bg-inset px-2 py-1 font-display text-xs font-semibold uppercase tracking-widest">
                Strategy & Operations
              </span>
              <h1 className="font-display text-5xl font-bold">{title}</h1>
              <p className="mt-4 text-sm font-medium text-ink-secondary">
                Shared with {(document.collaborators ?? []).length || 1} members · Auto-saved 2m ago
              </p>
            </div>

            <div className="mb-8 flex items-center justify-between gap-4">
              <h2 className="font-display text-3xl font-bold">Objective: Collaborative Notes</h2>
              <Button variant="primary" onClick={addBlock}>
                <span className="inline-flex items-center gap-2">
                  <Plus size={18} /> Add block
                </span>
              </Button>
            </div>

            <div className="grid gap-4">
              {blocks.length === 0 ? (
                <div className="border-2 border-ink-primary bg-bg-inset p-8 shadow-brutalSm">
                  <h3 className="font-display text-3xl font-bold">Start typing together</h3>
                  <p className="mt-2 text-ink-secondary">
                    Add a block, open this document in another tab, and edits will sync through the WebSocket backend.
                  </p>
                </div>
              ) : (
                blocks.map((block) => (
                  <NoteBlock
                    key={block.id}
                    block={block}
                    sendOperation={sendOperation}
                  />
                ))
              )}
            </div>
            {Object.keys(collaborators).length > 0 && (
              <div className="fixed bottom-10 right-10 border-2 border-ink-primary bg-bg-panel p-3 text-sm font-bold text-accent-secondary shadow-brutalSm">
                {Object.values(collaborators)[0]?.user_id.slice(0, 8)} is typing...
              </div>
            )}
          </div>
        </section>
      )}
      {shareOpen && (
        <ShareModal
          title={title}
          activeCollaborators={Object.keys(collaborators).length + 1}
          onClose={() => setShareOpen(false)}
        />
      )}
    </main>
  );
}
