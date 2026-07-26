import { Eraser, Highlighter, MousePointer2, PenLine, Save, Square, StickyNote, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type WhiteboardTool = "select" | "rect" | "sticky" | "draw" | "highlight" | "erase" | "delete";

const tools: Array<{ id: WhiteboardTool; label: string; icon: LucideIcon }> = [
  { id: "select", label: "Select", icon: MousePointer2 },
  { id: "rect", label: "Rectangle", icon: Square },
  { id: "sticky", label: "Sticky", icon: StickyNote },
  { id: "draw", label: "Draw", icon: PenLine },
  { id: "highlight", label: "Highlight", icon: Highlighter },
  { id: "erase", label: "Erase", icon: Eraser },
  { id: "delete", label: "Delete", icon: Trash2 },
];

export function Toolbar({
  activeTool,
  onToolChange,
  onSave,
  saveStatus,
}: {
  activeTool: WhiteboardTool;
  onToolChange: (tool: WhiteboardTool) => void;
  onSave: () => void;
  saveStatus: "idle" | "saving" | "saved" | "error";
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink-primary bg-bg-panel p-3">
      <div className="flex items-center gap-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onToolChange(tool.id)}
              className={[
                "group relative grid h-10 w-10 place-items-center border-2 border-ink-primary shadow-brutalSm brutal-transition",
                "transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:shadow-brutalMd active:translate-y-0 active:shadow-[1px_1px_0_#0B1F1A]",
                active ? "bg-accent-primary text-white" : "bg-bg-panel text-ink-primary",
              ].join(" ")}
              aria-label={tool.label}
            >
              <Icon size={18} />
              <span className="pointer-events-none absolute left-1/2 top-12 z-40 -translate-x-1/2 border-2 border-ink-primary bg-bg-panel px-2 py-1 text-xs font-medium opacity-0 shadow-brutalSm group-hover:opacity-100">
                {tool.label}
              </span>
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onSave}
        className="inline-flex items-center gap-2 border-2 border-ink-primary bg-bg-panel px-3 py-2 text-sm font-medium shadow-brutalSm brutal-transition hover:-translate-y-0.5 hover:shadow-brutalMd active:translate-y-0 active:shadow-[1px_1px_0_#0B1F1A]"
      >
        <Save size={16} />
        {saveStatus === "saving" ? "Saving" : saveStatus === "saved" ? "Saved" : saveStatus === "error" ? "Save failed" : "Save"}
      </button>
    </div>
  );
}
