"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Presentation, Plus, RefreshCw, Check, Edit2 } from "lucide-react";
import { Button } from "@/components/Button";
import { ConnectionStatusDot } from "@/components/ConnectionStatusDot";
import { PresenceAvatar } from "@/components/PresenceAvatar";
import { NoteBlock } from "@/components/NoteBlock";
import { WhiteboardCanvas } from "@/components/WhiteboardCanvas";
import { Toolbar, ToolType } from "@/components/Toolbar";
import { useDocSync } from "@/lib/hooks/useDocSync";

interface DocMeta {
  title: string;
  type: "note" | "board";
  created_by: string;
  last_seq: number;
}

export default function DocumentPage({ params }: { params: Promise<{ docId: string }> }) {
  const router = useRouter();
  const unwrappedParams = use(params);
  const docId = unwrappedParams.docId;

  const [userId, setUserId] = useState<string>("");
  const [meta, setMeta] = useState<DocMeta | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  
  // Title editing state
  const [title, setTitle] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  
  // Whiteboard active tool
  const [activeTool, setActiveTool] = useState<ToolType>("select");
  
  // Collapsing action state
  const [collapsing, setCollapsing] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem("collab_user_id");
    if (!id) {
      id = "user_" + Math.random().toString(36).substring(2, 7);
      localStorage.setItem("collab_user_id", id);
    }
    setUserId(id);
  }, []);

  // Fetch document metadata first
  const fetchMeta = async () => {
    try {
      setLoadingMeta(true);
      const res = await fetch(`http://localhost:8000/documents/${docId}`);
      if (res.ok) {
        const data = await res.json();
        setMeta(data);
        setTitle(data.title);
      } else {
        router.push("/documents");
      }
    } catch (err) {
      console.error("Failed to fetch document meta:", err);
      router.push("/documents");
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    if (docId) {
      fetchMeta();
    }
  }, [docId]);

  // Hook sync - only load when userId is resolved
  const { state, sendOperation, connectionStatus, collaborators } = useDocSync(
    docId,
    userId || "anonymous"
  );

  const handleSaveTitle = async () => {
    if (!title.trim()) return;
    setIsEditingTitle(false);
    
    try {
      const res = await fetch(
        `http://localhost:8000/documents/${docId}?title=${encodeURIComponent(title.trim())}`,
        { method: "PATCH" }
      );
      if (res.ok && meta) {
        setMeta({ ...meta, title: title.trim() });
      }
    } catch (err) {
      console.error("Failed to update title:", err);
    }
  };

  // Trigger manual history collapse
  const handleCollapseHistory = async () => {
    try {
      setCollapsing(true);
      const res = await fetch(`http://localhost:8000/documents/${docId}/collapse`, {
        method: "POST",
      });
      if (res.ok) {
        alert("Operation history collapsed into database snapshot successfully!");
      }
    } catch (err) {
      console.error("Failed to collapse history:", err);
    } finally {
      setCollapsing(false);
    }
  };

  // Note editor actions
  const handleAddNoteBlock = () => {
    const newBlockId = `block_${Math.random().toString(36).substring(2, 9)}`;
    sendOperation({
      op_type: "insert",
      payload: {
        id: newBlockId,
        content: "",
        colorIndex: Object.keys(state.data).length,
      },
    });
  };

  const handleUpdateNoteBlock = (blockId: string, text: string) => {
    sendOperation({
      op_type: "update",
      payload: {
        id: blockId,
        content: text,
      },
    });
  };

  const handleDeleteNoteBlock = (blockId: string) => {
    sendOperation({
      op_type: "delete",
      payload: {
        id: blockId,
      },
    });
  };

  // Whiteboard canvas actions
  const handleSendCanvasOp = (op: any) => {
    sendOperation(op);
  };

  const handleCursorMove = (x: number, y: number) => {
    sendOperation({
      op_type: "cursor_move",
      payload: { x, y },
    });
  };

  const handleClearWhiteboard = () => {
    if (confirm("Are you sure you want to clear all shapes on the canvas?")) {
      Object.keys(state.data).forEach((shapeId) => {
        sendOperation({
          op_type: "delete",
          payload: { id: shapeId },
        });
      });
    }
  };

  if (loadingMeta || !userId) {
    return (
      <div className="flex h-screen items-center justify-center bg-bg-canvas font-mono text-sm font-bold text-ink-secondary">
        CONNECTING TO SURFACE INSTANCE...
      </div>
    );
  }

  const isNote = meta?.type === "note";

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-bg-canvas text-ink-primary">
      {/* Top Header Bar */}
      <header className="flex flex-col md:flex-row md:items-center justify-between border-b-2 border-ink-primary bg-bg-panel px-6 py-4 gap-4 z-10">
        <div className="flex items-center gap-4">
          {/* Back button */}
          <button
            onClick={() => router.push("/documents")}
            className="border-2 border-ink-primary p-1.5 bg-bg-panel hover:bg-bg-inset transition-colors duration-200"
            title="Back to Documents"
          >
            <ArrowLeft size={16} />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-ink-secondary">
              {isNote ? <BookOpen size={16} /> : <Presentation size={16} />}
            </span>

            {/* Editable Title */}
            {isEditingTitle ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTitle()}
                  className="border-2 border-ink-primary bg-bg-inset px-2 py-0.5 font-display text-lg font-black uppercase tracking-tight outline-none focus:border-accent-secondary"
                  maxLength={30}
                  autoFocus
                />
                <button
                  onClick={handleSaveTitle}
                  className="border-2 border-ink-primary p-1 bg-bg-panel text-accent-primary"
                >
                  <Check size={14} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 group">
                <h2 className="font-display text-lg md:text-xl font-black uppercase tracking-tight">
                  {meta?.title}
                </h2>
                <button
                  onClick={() => setIsEditingTitle(true)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:bg-bg-inset border border-transparent hover:border-ink-primary"
                  title="Rename"
                >
                  <Edit2 size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Real-time details */}
        <div className="flex flex-wrap items-center gap-4">
          {/* Active Collaborators */}
          <div className="flex items-center">
            <span className="font-mono text-[10px] font-bold text-ink-muted uppercase mr-2 tracking-wider">
              IN ROOM:
            </span>
            <div className="flex -space-x-1.5 overflow-hidden">
              {/* Me */}
              <PresenceAvatar userId={userId} color="#1B4DFF" />
              
              {/* Collaborators */}
              {Object.values(collaborators)
                .filter((c) => c.status !== "left" && c.user_id !== userId)
                .map((collab) => (
                  <PresenceAvatar
                    key={collab.user_id}
                    userId={collab.user_id}
                    color={collab.color}
                  />
                ))}
            </div>
          </div>

          {/* Sync status */}
          <ConnectionStatusDot status={connectionStatus} />

          {/* Collapsing button */}
          <Button
            variant="secondary"
            onClick={handleCollapseHistory}
            disabled={collapsing}
            className="flex items-center gap-1.5 !px-3 !py-1 !text-xs"
          >
            <RefreshCw size={12} className={collapsing ? "animate-spin" : ""} />
            Collapse Ops
          </Button>

          <span className="hidden md:inline font-mono text-[9px] text-ink-muted uppercase">
            seq: {state.last_seq}
          </span>
        </div>
      </header>

      {/* Main workspace canvas */}
      <main className="flex-1 overflow-auto p-6 relative">
        {isNote ? (
          /* Notes Block Layout */
          <div className="max-w-6xl mx-auto flex flex-col gap-6 h-full">
            <div className="flex justify-between items-center border-b-2 border-ink-primary/10 pb-4">
              <h3 className="font-display text-xl font-bold uppercase tracking-tight text-ink-secondary">
                Note Blocks Grid
              </h3>
              <Button variant="primary" onClick={handleAddNoteBlock} className="flex items-center gap-2">
                <Plus size={16} /> Add block
              </Button>
            </div>
            
            {Object.keys(state.data).length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-ink-primary/20 bg-bg-panel p-12 text-center">
                <h4 className="font-display text-lg font-bold text-ink-secondary uppercase mb-2">
                  No note blocks present
                </h4>
                <p className="font-sans text-xs text-ink-muted mb-4">
                  Add blocks below to start typing. All content is synced instantly via operational state messages.
                </p>
                <Button variant="primary" onClick={handleAddNoteBlock}>
                  Create First Block
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-12">
                {Object.entries(state.data).map(([blockId, block]: any) => (
                  <NoteBlock
                    key={blockId}
                    id={blockId}
                    content={block.content || ""}
                    colorIndex={block.colorIndex || 0}
                    onUpdate={handleUpdateNoteBlock}
                    onDelete={handleDeleteNoteBlock}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Whiteboard Canvas Layout */
          <div className="flex flex-col h-full gap-4">
            <div className="flex justify-between items-center">
              <Toolbar
                activeTool={activeTool}
                onChangeTool={setActiveTool}
              />
              <span className="font-mono text-[10px] text-ink-muted uppercase">
                ACTIVE TOOL: <span className="font-bold text-accent-primary">{activeTool}</span>
              </span>
            </div>
            <div className="flex-1 relative min-h-[400px]">
              <WhiteboardCanvas
                shapes={state.data as any}
                activeTool={activeTool}
                collaborators={collaborators}
                onSendOp={handleSendCanvasOp}
                onCursorMove={handleCursorMove}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
