import React from "react";
import { MousePointer, Square, Circle, Type, Eraser, Milestone, StickyNote } from "lucide-react";

export type ToolType = "select" | "rectangle" | "circle" | "text" | "arrow" | "eraser" | "sticky";

interface ToolbarProps {
  activeTool: ToolType;
  onChangeTool: (tool: ToolType) => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  activeTool,
  onChangeTool,
}) => {
  const tools = [
    { id: "select", icon: MousePointer, label: "Select / Move (V)" },
    { id: "rectangle", icon: Square, label: "Rectangle (R)" },
    { id: "circle", icon: Circle, label: "Circle (O)" },
    { id: "arrow", icon: Milestone, label: "Arrow (A)" },
    { id: "text", icon: Type, label: "Text (T)" },
    { id: "sticky", icon: StickyNote, label: "Sticky Note (S)" },
    { id: "eraser", icon: Eraser, label: "Eraser (E)" },
  ] as const;

  return (
    <div className="flex items-center gap-1.5 border-2 border-ink-primary bg-bg-panel p-1.5 shadow-[2px_2px_0px_0px_var(--color-ink-primary)]">
      {tools.map((tool) => {
        const Icon = tool.icon;
        const isActive = activeTool === tool.id;

        return (
          <button
            key={tool.id}
            onClick={() => onChangeTool(tool.id as ToolType)}
            className={`group relative p-2 border-2 transition-all duration-200 ${
              isActive
                ? "bg-accent-primary border-ink-primary text-bg-panel"
                : "bg-bg-panel border-transparent text-ink-primary hover:border-ink-primary hover:bg-bg-inset"
            }`}
            title={tool.label}
          >
            <Icon size={18} />
            
            {/* Brutalist Tooltip */}
            <span className="pointer-events-none absolute -bottom-10 left-1/2 -translate-x-1/2 scale-0 opacity-0 group-hover:scale-100 group-hover:opacity-100 transition-all duration-150 border-2 border-ink-primary bg-bg-panel px-2 py-0.5 text-[10px] font-mono text-ink-primary whitespace-nowrap shadow-[2px_2px_0px_var(--color-ink-primary)] z-50">
              {tool.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
