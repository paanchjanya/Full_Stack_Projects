"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { LayoutGrid, Plus, Users, ArrowRight, ShieldCheck, Zap, Activity, BookOpen } from "lucide-react";
import TopBar from "@/components/TopBar";
import { getWorkspaceAccent } from "@/components/WorkspaceSidebar";
import BlueprintBackground from "@/components/visual-system/BlueprintBackground";
import DotMatrixBackground from "@/components/visual-system/DotMatrixBackground";

export default function Home() {
  const router = useRouter();
  const { refreshTrigger, triggerRefresh } = useAppStore();

  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [newWsDesc, setNewWsDesc] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch("/api/workspaces")
      .then((res) => {
        if (res.ok) return res.json();
        return [];
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setWorkspaces(data);
        }
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, [refreshTrigger]);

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
        setShowCreateModal(false);
        triggerRefresh();
        router.push(`/workspaces/${data.id}`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background font-sans relative">
      <BlueprintBackground />
      <TopBar />

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-12 relative z-10">
        {/* Hero Section */}
        <section className="bg-card-bg brutalist-border brutalist-shadow-md p-8 md:p-12 text-center md:text-left flex flex-col md:flex-row justify-between items-center gap-8 rounded-lg">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-block px-3 py-1 border border-border-dark bg-background rounded text-xs font-mono font-bold uppercase tracking-wider text-secondary-text">
              Engineering Operating System
            </div>
            <h1 className="font-display font-black text-4xl md:text-6xl uppercase tracking-tight leading-none text-foreground">
              IRONCLAD TASK ENGINE
            </h1>
            <p className="text-secondary-text text-sm md:text-base max-w-lg">
              A high-performance collaborative workspace inspired by Swiss editorial grids and digital brutalism. Designed for speed, clarity, and developer productivity.
            </p>
          </div>

          <div className="shrink-0 flex flex-col gap-3 w-full md:w-auto">
            {workspaces.length > 0 ? (
              <Link
                href={`/workspaces/${workspaces[0].id}`}
                className="brutalist-btn brutalist-btn-primary py-3 px-6 text-sm text-center"
              >
                Go to Workspace <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                onClick={() => setShowCreateModal(true)}
                className="brutalist-btn brutalist-btn-primary py-3 px-6 text-sm"
              >
                Create Workspace <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>

        {/* Dashboard Workspaces Panel */}
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
            <h2 className="font-display font-black text-2xl uppercase tracking-tight flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" /> Workspaces
            </h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="brutalist-btn brutalist-btn-secondary text-xs py-1.5"
            >
              <Plus className="h-3.5 w-3.5" /> New Workspace
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 bg-border-dark/10 animate-pulse brutalist-border rounded" />
              ))}
            </div>
          ) : workspaces.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {workspaces.map((ws) => {
                const accent = getWorkspaceAccent(ws.name);
                return (
                  <div
                    key={ws.id}
                    className="bg-card-bg brutalist-border brutalist-shadow-sm p-6 flex flex-col justify-between h-44 hover:brutalist-shadow-md transition-all hover:translate-y-[-2px] rounded-lg"
                    style={{ borderLeft: `6px solid ${accent.hex}` }}
                  >
                    <div>
                      <h3 className="font-display font-black text-xl uppercase tracking-tight truncate">
                        {ws.name}
                      </h3>
                      <p className="text-xs text-secondary-text mt-1.5 line-clamp-2">
                        {ws.description || "No description provided."}
                      </p>
                    </div>

                    <div className="flex justify-between items-center mt-4 pt-3 border-t border-border-dark/10">
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-secondary-text flex items-center gap-1.5">
                        <Users className="h-4 w-4" /> {ws.memberIds?.length || 0} Members
                      </span>
                      <Link
                        href={`/workspaces/${ws.id}`}
                        className="text-xs font-bold font-mono hover:underline flex items-center gap-0.5 text-primary-accent"
                      >
                        Enter <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center bg-card-bg brutalist-border border-dashed space-y-4 rounded-lg">
              <p className="font-mono text-sm text-secondary-text">No workspaces created yet.</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="brutalist-btn brutalist-btn-primary text-xs"
              >
                Create Workspace
              </button>
            </div>
          )}
        </section>

        {/* Feature Grid Section */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-card-bg brutalist-border p-6 space-y-2 rounded-lg">
            <Zap className="h-8 w-8 text-warning-accent" />
            <h3 className="font-display font-black text-lg uppercase">Instant Sync</h3>
            <p className="text-xs text-secondary-text">
              Real-time collaboration streams card state changes across all devices using Server-Sent Events natively.
            </p>
          </div>
          <div className="bg-card-bg brutalist-border p-6 space-y-2 rounded-lg">
            <ShieldCheck className="h-8 w-8 text-success-accent" />
            <h3 className="font-display font-black text-lg uppercase">Audit Trail</h3>
            <p className="text-xs text-secondary-text">
              Complete log tracking of who moved cards, added comments, completed checklist items, or attached files.
            </p>
          </div>
          <div className="bg-card-bg brutalist-border p-6 space-y-2 rounded-lg">
            <Activity className="h-8 w-8 text-danger-accent" />
            <h3 className="font-display font-black text-lg uppercase">High Performance</h3>
            <p className="text-xs text-secondary-text">
              Built on a decoupled architecture using repositories and services over a structured MongoDB instance.
            </p>
          </div>
          <div className="bg-card-bg brutalist-border p-6 space-y-2 rounded-lg">
            <BookOpen className="h-8 w-8 text-info-accent" />
            <h3 className="font-display font-black text-lg uppercase">Industrial Style</h3>
            <p className="text-xs text-secondary-text">
              A developer-first aesthetic styled on strict typography, 2px borders, and monochrome contrasts.
            </p>
          </div>
        </section>
      </main>

      {/* Create Workspace Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface brutalist-border brutalist-shadow-lg w-full max-w-md p-6 relative rounded overflow-hidden">
            <DotMatrixBackground />
            <div className="relative z-10">
              <h2 className="font-display font-black text-2xl mb-4 uppercase tracking-tight">Create Workspace</h2>
              <form onSubmit={handleCreateWorkspace} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-bold uppercase mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    placeholder="e.g. Shield Tactical Operations"
                    className="w-full brutalist-input focus-ring"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold uppercase mb-1">Description (Optional)</label>
                  <textarea
                    value={newWsDesc}
                    onChange={(e) => setNewWsDesc(e.target.value)}
                    placeholder="Workspace scope, goals, team rules..."
                    className="w-full brutalist-input resize-none h-20 focus-ring"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="brutalist-btn brutalist-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="brutalist-btn brutalist-btn-primary">
                    Create Workspace
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
