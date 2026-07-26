"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Plus, LayoutGrid, ChevronRight, Users, LogOut, CheckSquare, Briefcase } from "lucide-react";
import IroncladSymbol from "@/components/visual-system/IroncladSymbol";

// Workspace Accent Color Resolver
export const getWorkspaceAccent = (name = "") => {
  const hash = name.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colors = [
    { name: "Amber", hex: "#F59E0B" },
    { name: "Emerald", hex: "#10B981" },
    { name: "Purple", hex: "#7C3AED" },
    { name: "Orange", hex: "#EA580C" },
    { name: "Sky", hex: "#0EA5E9" }
  ];
  return colors[hash % colors.length];
};

export default function WorkspaceSidebar() {
  const router = useRouter();
  const params = useParams();
  const workspaceId = params?.workspaceId as string | undefined;
  const boardId = params?.boardId as string | undefined;

  const { refreshTrigger, triggerRefresh, activeWorkspaceId, setActiveWorkspaceId } = useAppStore();

  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<any>(null);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [showBoardModal, setShowBoardModal] = useState(false);
  
  // Form states
  const [newWsName, setNewWsName] = useState("");
  const [newWsDesc, setNewWsDesc] = useState("");
  const [newBoardTitle, setNewBoardTitle] = useState("");
  const [newBoardBg, setNewBoardBg] = useState("#111111");

  // Fetch workspaces on load and refresh
  useEffect(() => {
    fetch("/api/workspaces")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setWorkspaces(data);
          
          // Set active workspace
          const currentId = workspaceId || data[0]?.id;
          if (currentId) {
            setActiveWorkspaceId(currentId);
            const found = data.find((w) => w.id === currentId);
            if (found) setActiveWorkspace(found);
          }
        }
      });
  }, [workspaceId, refreshTrigger, setActiveWorkspaceId]);

  useEffect(() => {
    if (activeWorkspaceId && workspaces.length > 0) {
      const found = workspaces.find((w) => w.id === activeWorkspaceId);
      if (found) setActiveWorkspace(found);
    }
  }, [activeWorkspaceId, workspaces]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;

    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newWsName, description: newWsDesc }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewWsName("");
        setNewWsDesc("");
        setShowWorkspaceModal(false);
        triggerRefresh();
        router.push(`/workspaces/${data.id}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardTitle.trim() || !activeWorkspaceId) return;

    try {
      const res = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId,
          title: newBoardTitle,
          background: newBoardBg,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setNewBoardTitle("");
        setShowBoardModal(false);
        triggerRefresh();
        router.push(`/workspaces/${activeWorkspaceId}/boards/${data.id}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  const backgrounds = [
    { name: "Ink Black", value: "#111111" },
    { name: "Industrial Blue", value: "#1565C0" },
    { name: "Safety Orange", value: "#F57C00" },
    { name: "Crimson Red", value: "#D32F2F" },
    { name: "Forest Green", value: "#2E7D32" },
  ];

  const wsAccent = activeWorkspace ? getWorkspaceAccent(activeWorkspace.name) : { hex: "#1F1F1F" };

  return (
    <aside className="w-64 border-r-2 border-border-dark bg-sidebar flex flex-col h-screen select-none font-sans shrink-0">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b-2 border-border-dark flex items-center gap-2 bg-surface">
        <div className="w-8 h-8 bg-[#1F1F1F] flex items-center justify-center text-[#FAFAF8] border-2 border-border-dark brutalist-shadow-sm rounded">
          <IroncladSymbol className="w-5 h-5 text-white" strokeWidth={2.5} />
        </div>
        <span className="font-display font-black text-xl tracking-tight">IRONCLAD</span>
        <span className="text-[10px] font-mono border border-border-dark px-1 bg-background">v2.0</span>
      </div>

      {/* Workspace Selector */}
      <div className="p-4 border-b-2 border-border-dark bg-background/50">
        <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-secondary-text mb-2">
          Active Workspace
        </label>
        
        {/* Dynamic Accent Border Left */}
        <div className="relative flex items-center">
          <span 
            className="absolute left-2.5 w-2 h-2 rounded-full border border-border-dark" 
            style={{ backgroundColor: wsAccent.hex }} 
          />
          <select
            value={activeWorkspaceId || ""}
            onChange={(e) => {
              const val = e.target.value;
              setActiveWorkspaceId(val);
              router.push(`/workspaces/${val}`);
            }}
            className="w-full font-mono text-xs brutalist-input pl-7 pr-8 appearance-none py-1.5 focus-ring"
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-foreground">
            <ChevronRight className="h-3 w-3 transform rotate-90" />
          </div>
        </div>

        <button
          onClick={() => setShowWorkspaceModal(true)}
          className="mt-2.5 w-full text-[11px] brutalist-btn brutalist-btn-secondary py-1"
        >
          <Plus className="h-3 w-3" /> New Workspace
        </button>
      </div>

      {/* Boards Section */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-secondary-text flex items-center gap-1.5">
              <LayoutGrid className="h-3.5 w-3.5" /> Boards
            </span>
            {activeWorkspaceId && (
              <button
                onClick={() => setShowBoardModal(true)}
                className="p-1 hover:bg-background border border-transparent hover:border-border-dark rounded"
                title="Create Board"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="space-y-1">
            {activeWorkspace?.boards && activeWorkspace.boards.length > 0 ? (
              activeWorkspace.boards.map((b: any) => {
                const isActive = b.id === boardId;
                return (
                  <Link
                    key={b.id}
                    href={`/workspaces/${activeWorkspaceId}/boards/${b.id}`}
                    className={`flex items-center gap-2.5 px-3 py-2 text-xs font-semibold border-2 rounded transition-all duration-150 ${
                      isActive
                        ? "bg-primary-accent text-white border-border-dark brutalist-shadow-sm translate-y-[-1px]"
                        : "hover:bg-background/80 border-transparent hover:translate-y-[-1px]"
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded border border-border-dark shrink-0"
                      style={{ backgroundColor: b.background }}
                    />
                    <span className="truncate">{b.title}</span>
                  </Link>
                );
              })
            ) : (
              <div className="text-[11px] text-secondary-text font-mono p-3 border border-dashed border-border-dark rounded bg-background/30">
                No active boards. Create one above.
              </div>
            )}
          </div>
        </div>

        {activeWorkspaceId && (
          <div className="pt-2.5 border-t border-border-dark/10 space-y-1">
            <Link
              href={`/workspaces/${activeWorkspaceId}`}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold hover:bg-background/80 rounded border-2 border-transparent"
            >
              <Users className="h-4 w-4 shrink-0 text-secondary-text" />
              <span>Workspace Members</span>
            </Link>
          </div>
        )}
      </div>

      {/* Footer Section */}
      <div className="p-4 border-t-2 border-border-dark bg-background/30 mt-auto flex flex-col gap-2">
        <button
          onClick={handleLogout}
          className="w-full brutalist-btn brutalist-btn-secondary text-[11px] py-1.5"
        >
          <LogOut className="h-3 w-3" /> Log Out Session
        </button>
      </div>

      {/* Create Workspace Modal */}
      {showWorkspaceModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface brutalist-border brutalist-shadow-lg w-full max-w-md p-6 relative rounded">
            <h2 className="font-display font-black text-2xl mb-4 uppercase tracking-tight">Create Workspace</h2>
            <form onSubmit={handleCreateWorkspace} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={newWsName}
                  onChange={(e) => setNewWsName(e.target.value)}
                  placeholder="e.g. Stark Labs"
                  className="w-full brutalist-input focus-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Description (Optional)</label>
                <textarea
                  value={newWsDesc}
                  onChange={(e) => setNewWsDesc(e.target.value)}
                  placeholder="Workspace scope, projects, team rules..."
                  className="w-full brutalist-input resize-none h-20 focus-ring"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowWorkspaceModal(false)}
                  className="brutalist-btn brutalist-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="brutalist-btn brutalist-btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Board Modal */}
      {showBoardModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface brutalist-border brutalist-shadow-lg w-full max-w-md p-6 relative rounded">
            <h2 className="font-display font-black text-2xl mb-4 uppercase tracking-tight">Create Board</h2>
            <form onSubmit={handleCreateBoard} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Board Title</label>
                <input
                  type="text"
                  required
                  value={newBoardTitle}
                  onChange={(e) => setNewBoardTitle(e.target.value)}
                  placeholder="e.g. Flight Controls"
                  className="w-full brutalist-input focus-ring"
                />
              </div>
              <div>
                <label className="block text-xs font-mono font-bold uppercase mb-1">Background Theme</label>
                <div className="grid grid-cols-5 gap-2">
                  {backgrounds.map((bg) => (
                    <button
                      key={bg.value}
                      type="button"
                      onClick={() => setNewBoardBg(bg.value)}
                      className={`h-10 rounded border-2 transition-all relative ${
                        newBoardBg === bg.value ? "border-foreground scale-105" : "border-transparent"
                      }`}
                      style={{ backgroundColor: bg.value }}
                      title={bg.name}
                    >
                      {newBoardBg === bg.value && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full border border-black" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBoardModal(false)}
                  className="brutalist-btn brutalist-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="brutalist-btn brutalist-btn-primary">
                  Create Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
