"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { NoteBlockData, Operation } from "@/lib/types";

export function NoteBlock({
  block,
  sendOperation,
}: {
  block: NoteBlockData;
  sendOperation: (operation: Omit<Operation, "doc_id" | "user_id">) => void;
}) {
  const [content, setContent] = useState(block.content);

  useEffect(() => {
    setContent(block.content);
  }, [block.content]);

  useEffect(() => {
    if (content === block.content) {
      return;
    }

    const timer = window.setTimeout(() => {
      sendOperation({
        op_type: "update",
        payload: {
          id: block.id,
          content,
          order: block.order,
          color: block.color,
        },
      });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [block.color, block.content, block.id, block.order, content, sendOperation]);

  return (
    <article
      className="relative border-2 border-ink-primary bg-bg-inset p-6 shadow-brutalSm brutal-transition hover:shadow-brutalMd"
      style={{ borderLeftColor: block.color ?? "#0E7C66" }}
    >
      <span
        className="absolute -left-4 top-6 h-6 w-6 border-2 border-ink-primary"
        style={{ backgroundColor: block.color ?? "#A9D9F5" }}
      />
      <span className="absolute -top-3 left-4 border-2 border-ink-primary bg-accent-secondary px-2 py-0.5 font-display text-xs font-semibold uppercase text-white">
        Internal note
      </span>
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        className="min-h-28 w-full resize-y border-0 bg-transparent p-3 text-lg leading-8 text-ink-primary outline-none"
      />
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => sendOperation({ op_type: "delete", payload: { id: block.id } })}
          aria-label="Delete note block"
          title="Delete"
          className="grid h-10 w-10 place-items-center border-2 border-ink-primary bg-accent-danger text-white shadow-brutalSm brutal-transition hover:-translate-y-0.5 hover:shadow-brutalMd active:translate-y-0 active:shadow-[1px_1px_0_#0B1F1A]"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </article>
  );
}
