"use client";

import { Archive, Edit3, Grid2X2, LayoutDashboard, Menu, PanelLeftClose, Plus } from "lucide-react";
import { useState } from "react";

export function SyncSidebar({
  active = "dashboard",
  onNewProject,
  onNavigate,
}: {
  active?: "dashboard" | "editor" | "whiteboard" | "archive";
  onNewProject?: () => void;
  onNavigate?: (section: "dashboard" | "editor" | "whiteboard" | "archive") => void;
}) {
  const [open, setOpen] = useState(true);
  const items = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "editor", label: "Editor", icon: Edit3 },
    { id: "whiteboard", label: "Whiteboard", icon: Grid2X2 },
    { id: "archive", label: "Archive", icon: Archive },
  ] as const;

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed left-4 top-4 z-50 grid h-12 w-12 place-items-center border-2 border-ink-primary bg-bg-panel shadow-brutalMd md:flex"
          aria-label="Open sidebar"
          title="Open sidebar"
        >
          <Menu size={22} />
        </button>
      )}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-40 hidden w-72 shrink-0 flex-col border-r-2 border-ink-primary bg-bg-panel p-5 shadow-brutalMd transition-transform duration-brutal ease-brutal md:flex",
          open ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
      <div className="mb-10 flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center border-2 border-ink-primary bg-accent-primary text-white">
          <Grid2X2 size={20} />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold">SyncBoard</h1>
          <p className="text-sm text-ink-secondary">Collaborative Space</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="ml-auto grid h-9 w-9 place-items-center border-2 border-transparent hover:border-ink-primary hover:bg-bg-inset"
          aria-label="Close sidebar"
          title="Close sidebar"
        >
          <PanelLeftClose size={20} />
        </button>
      </div>
      <nav className="flex flex-col gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              type="button"
              key={item.id}
              onClick={() => onNavigate?.(item.id)}
              className={[
                "flex items-center gap-3 border-2 border-transparent p-3 text-left font-medium",
                isActive
                  ? "border-ink-primary bg-accent-secondary text-white"
                  : "text-ink-secondary hover:border-ink-primary hover:bg-bg-inset",
              ].join(" ")}
            >
              <Icon size={20} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="mt-auto border-t-2 border-ink-muted/50 pt-6">
        <button
          type="button"
          onClick={onNewProject}
          className="flex w-full items-center justify-center gap-2 border-2 border-ink-primary bg-accent-primary p-3 font-medium text-white shadow-brutalMd brutal-transition hover:-translate-y-0.5"
        >
          <Plus size={20} />
          New Project
        </button>
      </div>
      </aside>
      <div className={open ? "hidden w-72 shrink-0 md:block" : "hidden md:block"} />
    </>
  );
}
