"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import WorkspaceSidebar from "@/components/WorkspaceSidebar";
import TopBar from "@/components/TopBar";
import { useAppStore } from "@/lib/store";
import { LayoutGrid, Users, Plus, UserPlus, Trash, ChevronRight, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { getWorkspaceAccent } from "@/components/WorkspaceSidebar";
import DraftingGridBackground from "@/components/visual-system/DraftingGridBackground";
import IroncladSymbol from "@/components/visual-system/IroncladSymbol";

export default function WorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const workspaceId = params?.workspaceId as string;

  const { refreshTrigger, triggerRefresh } = useAppStore();

  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);
    fetch(`/api/workspaces/${workspaceId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Workspace not found");
        return res.json();
      })
      .then((data) => {
        setWorkspace(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [workspaceId, refreshTrigger]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail }),
      });
      if (res.ok) {
        setSuccessMsg(`Successfully added ${inviteEmail} to workspace!`);
        setInviteEmail("");
        triggerRefresh();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || "Failed to invite user");
      }
    } catch (err) {
      setErrorMsg("Failed to invite user");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/members`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memberId }),
      });
      if (res.ok) {
        triggerRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteWorkspace = async () => {
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        triggerRefresh();
        router.push("/");
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-background">
        <WorkspaceSidebar />
        <div className="flex-1 flex flex-col">
          <TopBar />
          <div className="flex-1 p-8 space-y-6 bg-surface">
            <div className="h-8 bg-border-dark/10 w-64 animate-pulse brutalist-border rounded" />
            <div className="grid grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-border-dark/10 animate-pulse brutalist-border rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!workspace) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <div className="text-center p-8 bg-card-bg brutalist-border brutalist-shadow-md max-w-sm rounded-lg">
          <h2 className="font-display font-black text-2xl mb-2 text-danger-accent">WORKSPACE NOT FOUND</h2>
          <p className="text-xs text-secondary-text mb-4">The workspace you are looking for does not exist or you don't have access.</p>
          <Link href="/" className="brutalist-btn brutalist-btn-primary text-xs">
            Return Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const accent = getWorkspaceAccent(workspace.name);

  return (
    <div className="flex h-screen bg-background">
      <WorkspaceSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        
        <main className="flex-1 overflow-y-auto p-8 font-sans bg-surface relative">
          <DraftingGridBackground />
          {/* Header Panel */}
          <div 
            className="bg-card-bg brutalist-border brutalist-shadow-sm p-6 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 rounded-lg relative z-10"
            style={{ borderLeft: `6px solid ${accent.hex}` }}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono border border-border-dark px-2 py-0.5 rounded font-black uppercase bg-background text-secondary-text flex items-center gap-1.5">
                  <IroncladSymbol className="w-3.5 h-3.5" /> Workspace
                </span>
                <span className="text-[9px] font-mono border border-border-dark px-2 py-0.5 rounded font-black uppercase bg-[#1F1F1F] text-[#FAFAF8]">
                  {accent.name} accent
                </span>
              </div>
              <h1 className="font-display font-black text-4xl uppercase tracking-tight mt-1.5">{workspace.name}</h1>
              <p className="text-secondary-text text-xs mt-1 max-w-xl">
                {workspace.description || "No description provided. Invite members or configure boards using the side panels."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="brutalist-btn brutalist-btn-danger text-xs py-1.5"
              >
                <Trash className="h-3.5 w-3.5" /> Delete Workspace
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start relative z-10">
            {/* Left side: Boards grid */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex items-center justify-between border-b-2 border-border-dark pb-2">
                <h2 className="font-display font-black text-2xl uppercase tracking-tight flex items-center gap-2">
                  <LayoutGrid className="h-5 w-5" /> Boards
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {workspace.boards && workspace.boards.length > 0 ? (
                  workspace.boards.map((board: any) => (
                    <Link
                      key={board.id}
                      href={`/workspaces/${workspaceId}/boards/${board.id}`}
                      className="bg-card-bg brutalist-border brutalist-shadow-sm hover:brutalist-shadow-md transition-all hover:translate-y-[-2px] p-5 flex flex-col justify-between h-36 rounded-lg"
                    >
                      <div>
                        <span className="text-[9px] font-mono border border-border-dark px-1.5 py-0.5 uppercase font-black bg-background text-secondary-text">
                          {board.visibility}
                        </span>
                        <h3 className="font-display font-black text-lg uppercase tracking-tight mt-2 truncate text-foreground">
                          {board.title}
                        </h3>
                      </div>
                      <div className="flex justify-between items-center mt-4">
                        <span className="text-[10px] font-mono text-secondary-text">
                          {new Date(board.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                        <span
                          className="w-4 h-4 rounded border border-border-dark shrink-0"
                          style={{ backgroundColor: board.background }}
                        />
                      </div>
                    </Link>
                  ))
                ) : (
                  <div className="sm:col-span-2 p-8 text-center bg-card-bg brutalist-border border-dashed rounded-lg">
                    <p className="font-mono text-xs text-secondary-text mb-4">No boards created in this workspace yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right side: Members panel */}
            <div className="space-y-6">
              <div className="bg-card-bg brutalist-border brutalist-shadow-sm p-6 space-y-4 rounded-lg">
                <h2 className="font-display font-black text-xl uppercase tracking-tight flex items-center gap-2 border-b-2 border-border-dark pb-2">
                  <Users className="h-5 w-5" /> Members ({workspace.members?.length || 0})
                </h2>

                {/* Member list */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {workspace.members?.map((member: any) => {
                    const isOwner = member.id === workspace.ownerId;
                    return (
                      <div key={member.id} className="flex items-center justify-between border border-border-dark p-2.5 bg-background rounded">
                        <div className="flex items-center gap-2 min-w-0">
                          {member.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={member.image}
                              alt={member.name}
                              className="w-6 h-6 rounded-full border border-border-dark"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-border-dark/10 flex items-center justify-center text-xs font-mono font-bold">
                              {member.name.charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate leading-tight">{member.name}</p>
                            <p className="text-[9px] text-secondary-text truncate leading-tight font-mono">{member.email}</p>
                          </div>
                        </div>

                        <div>
                          {isOwner ? (
                            <span className="text-[9px] font-mono border border-border-dark bg-[#1F1F1F] text-[#FAFAF8] px-1.5 py-0.5 rounded font-black uppercase">
                              Owner
                            </span>
                          ) : (
                            <button
                              onClick={() => handleRemoveMember(member.id)}
                              className="p-1 text-danger-accent hover:bg-danger-accent/10 border border-transparent hover:border-danger-accent rounded transition-colors"
                              title="Remove member"
                            >
                              <Trash className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Invite Member form */}
                <form onSubmit={handleInvite} className="pt-3 border-t border-border-dark/20 space-y-2">
                  <label className="block text-[10px] font-mono font-bold uppercase tracking-wider text-secondary-text">
                    Invite Member
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="teammate@email.com"
                      className="flex-1 brutalist-input text-xs py-1.5 px-2.5 focus-ring"
                    />
                    <button type="submit" className="brutalist-btn brutalist-btn-primary text-xs py-1.5 px-3">
                      <UserPlus className="h-4 w-4" /> Add
                    </button>
                  </div>
                  {errorMsg && <p className="text-[10px] font-bold text-danger-accent font-mono mt-1">{errorMsg}</p>}
                  {successMsg && <p className="text-[10px] font-bold text-success-accent font-mono mt-1">{successMsg}</p>}
                </form>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface brutalist-border brutalist-shadow-lg w-full max-w-sm p-6 relative text-center rounded-lg">
            <ShieldAlert className="h-10 w-10 text-danger-accent mx-auto mb-4" />
            <h2 className="font-display font-black text-xl mb-2 uppercase tracking-tight">Delete Workspace?</h2>
            <p className="text-xs text-secondary-text mb-6">
              This action will permanently delete workspace <strong>{workspace.name}</strong>, including all boards, lists, and task cards. This action is irreversible.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="brutalist-btn brutalist-btn-secondary py-1.5"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteWorkspace}
                className="brutalist-btn brutalist-btn-danger py-1.5"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
