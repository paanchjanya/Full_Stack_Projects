"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { Plus, BookOpen, Presentation, Calendar, User, Trash2 } from "lucide-react";

interface DocInfo {
  doc_id: string;
  title: string;
  type: "note" | "board";
  created_by: string;
  last_seq: number;
  updated_at: string;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string>("");
  const [documents, setDocuments] = useState<DocInfo[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Creation modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDocType, setNewDocType] = useState<"note" | "board">("note");
  const [newDocTitle, setNewDocTitle] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem("collab_user_id");
    if (!id) {
      id = "user_" + Math.random().toString(36).substring(2, 7);
      localStorage.setItem("collab_user_id", id);
    }
    setUserId(id);
  }, []);

  const fetchDocs = async (uid: string) => {
    try {
      setLoading(true);
      const res = await fetch(`http://localhost:8000/documents?user_id=${uid}`);
      if (res.ok) {
        const data = await res.json();
        setDocuments(data);
      }
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    if (!confirm("Are you sure you want to delete this document and all its collaborative history?")) {
      return;
    }
    
    try {
      const res = await fetch(`http://localhost:8000/documents/${docId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (userId) {
          fetchDocs(userId);
        }
      } else {
        alert("Failed to delete document");
      }
    } catch (err) {
      console.error("Error deleting document:", err);
      alert("Error deleting document");
    }
  };

  useEffect(() => {
    if (userId) {
      fetchDocs(userId);
    }
  }, [userId]);

  const handleOpenCreateModal = (type: "note" | "board") => {
    setNewDocType(type);
    setNewDocTitle(type === "note" ? "My Collaborative Note" : "My Collaborative Whiteboard");
    setIsModalOpen(true);
  };

  const handleCreateDocument = async () => {
    if (!newDocTitle.trim() || !userId) return;
    
    try {
      setCreating(true);
      const res = await fetch("http://localhost:8000/documents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: newDocTitle.trim(),
          type: newDocType,
          created_by: userId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setIsModalOpen(false);
        // Redirect to the newly created document page
        router.push(`/documents/${data.doc_id}`);
      }
    } catch (err) {
      console.error("Failed to create document:", err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-canvas px-6 py-12 md:px-12 lg:px-24">
      {/* Header Wordmark */}
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between border-b-4 border-ink-primary pb-6 gap-6">
        <div>
          <h1 className="font-display text-4xl md:text-5xl font-black uppercase tracking-tight text-ink-primary select-none">
            COLLAB.SURFACE
          </h1>
          <p className="font-mono text-xs font-bold text-ink-secondary mt-1 uppercase tracking-wider flex items-center gap-1.5">
            <User size={12} /> USER ID: <span className="text-accent-secondary">{userId}</span>
          </p>
        </div>

        {/* Brutalist Button Set */}
        <div className="flex flex-wrap gap-4">
          <Button variant="primary" onClick={() => handleOpenCreateModal("note")} className="flex items-center gap-2">
            <Plus size={16} /> New Note Block
          </Button>
          <Button variant="secondary" onClick={() => handleOpenCreateModal("board")} className="flex items-center gap-2">
            <Plus size={16} /> New Board Canvas
          </Button>
        </div>
      </header>

      {/* Document grid listing */}
      <main>
        {loading ? (
          <div className="font-mono text-sm text-ink-muted uppercase animate-pulse">
            Querying active collaborative instances...
          </div>
        ) : documents.length === 0 ? (
          <div className="border-2 border-ink-dashed p-12 bg-bg-panel text-center shadow-[4px_4px_0px_0px_var(--color-ink-primary)]">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-ink-secondary mb-2">
              No rooms detected
            </h2>
            <p className="font-sans text-sm text-ink-muted mb-6 max-w-md mx-auto leading-relaxed">
              Create a real-time Note block to type simultaneously, or launch a Whiteboard canvas to draw shapes with collaborators.
            </p>
            <div className="flex justify-center gap-4">
              <Button variant="primary" onClick={() => handleOpenCreateModal("note")}>
                Create Note
              </Button>
              <Button variant="secondary" onClick={() => handleOpenCreateModal("board")}>
                Create Board
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents.map((doc) => {
              const isNote = doc.type === "note";
              return (
                <div
                  key={doc.doc_id}
                  onClick={() => router.push(`/documents/${doc.doc_id}`)}
                  className="group relative cursor-pointer border-2 border-ink-primary bg-bg-panel p-6 shadow-[2px_2px_0px_var(--color-ink-primary)] hover:shadow-[4px_4px_0px_var(--color-ink-primary)] hover:-translate-y-0.5 transition-all duration-350"
                >
                  <div className="flex items-center justify-between border-b-2 border-ink-primary pb-3 mb-4">
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 border border-ink-primary font-mono text-[10px] font-bold text-bg-panel uppercase ${
                      isNote ? "bg-accent-primary" : "bg-accent-secondary"
                    }`}>
                      {isNote ? <BookOpen size={10} /> : <Presentation size={10} />}
                      {doc.type}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] text-ink-muted uppercase">
                        seq: {doc.last_seq}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDocument(doc.doc_id);
                        }}
                        className="p-1.5 border-2 border-ink-primary bg-bg-panel hover:bg-bg-inset text-ink-primary hover:text-accent-danger shadow-[2px_2px_0px_rgba(11,31,26,1)] hover:shadow-[3px_3px_0px_rgba(11,31,26,1)] active:shadow-[1px_1px_0px_rgba(11,31,26,1)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 cursor-pointer flex items-center justify-center"
                        title="Delete Document"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <h3 className="font-display text-xl font-extrabold uppercase tracking-tight text-ink-primary truncate mb-3 group-hover:text-accent-primary transition-colors">
                    {doc.title}
                  </h3>

                  <div className="flex items-center gap-1.5 font-mono text-[9px] text-ink-muted mt-6">
                    <Calendar size={11} />
                    <span>UPDATED: {new Date(doc.updated_at).toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Creation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={`Create Collaborative ${newDocType === "note" ? "Note" : "Board"}`}
      >
        <div className="flex flex-col gap-4">
          <div>
            <label className="block font-mono text-xs font-bold text-ink-secondary mb-1.5 uppercase">
              Document Name
            </label>
            <input
              type="text"
              value={newDocTitle}
              onChange={(e) => setNewDocTitle(e.target.value)}
              className="w-full border-2 border-ink-primary bg-bg-inset px-3 py-2 text-sm font-medium text-ink-primary focus:outline-none focus:border-accent-secondary shadow-[2px_2px_0px_var(--color-ink-primary)]"
              placeholder="e.g. Brainstorming session"
              maxLength={40}
              required
            />
          </div>

          <div className="mt-4 flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleCreateDocument}
              disabled={creating || !newDocTitle.trim()}
            >
              {creating ? "Creating..." : "Launch Room"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
