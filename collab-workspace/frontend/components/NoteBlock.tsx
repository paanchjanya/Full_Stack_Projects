import React, { useState, useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";

interface NoteBlockProps {
  id: string;
  content: string;
  colorIndex?: number;
  onUpdate: (id: string, newText: string) => void;
  onDelete: (id: string) => void;
}

const SIDE_BORDERS = [
  "border-l-accent-primary",
  "border-l-accent-secondary",
  "border-l-accent-danger",
  "border-l-accent-warning",
  "border-l-purple-600",
];

export const NoteBlock: React.FC<NoteBlockProps> = ({
  id,
  content,
  colorIndex = 0,
  onUpdate,
  onDelete,
}) => {
  const [localText, setLocalText] = useState(content);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Sync local text when remote update arrives
  useEffect(() => {
    setLocalText(content);
  }, [content]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setLocalText(val); // Optimistic: text updates locally in the input immediately

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      onUpdate(id, val);
    }, 300); // Debounce 300ms before sending sync operation
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const borderClass = SIDE_BORDERS[colorIndex % SIDE_BORDERS.length];

  return (
    <div className={`relative border-2 border-ink-primary border-l-[6px] ${borderClass} bg-bg-panel p-4 shadow-[2px_2px_0px_rgba(11,31,26,1)] hover:shadow-[4px_4px_0px_rgba(11,31,26,1)] hover:-translate-y-0.5 transition-all duration-350`}>
      <textarea
        value={localText}
        onChange={handleChange}
        placeholder="Start writing note block content..."
        className="w-full min-h-[100px] bg-transparent text-ink-primary font-sans text-sm outline-none resize-none placeholder-ink-muted leading-relaxed"
      />
      <div className="flex justify-between items-center mt-2 pt-2 border-t border-ink-primary/10">
        <span className="font-mono text-[9px] text-ink-muted">BLOCK ID: {id.substring(0, 8)}</span>
        <button
          onClick={() => onDelete(id)}
          className="p-1 border border-transparent hover:border-ink-primary hover:bg-bg-inset text-ink-muted hover:text-accent-danger transition-all duration-200"
          title="Delete Block"
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
};
