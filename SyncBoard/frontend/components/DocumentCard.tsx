"use client";

import { FileArchive, Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { colorForUser, initialsForUser } from "@/lib/avatar";
import type { DocumentKind, DocumentMeta } from "@/lib/types";

const badgeClasses: Record<DocumentKind, string> = {
  document: "bg-tag-navy text-white",
  note: "bg-tag-green text-white",
  whiteboard: "bg-tag-terracotta text-white",
  asset: "bg-tag-charcoal text-white",
  project: "bg-tag-navy text-white",
};

function cardKind(document: DocumentMeta): DocumentKind {
  return document.doc_type ?? (document.type === "board" ? "whiteboard" : "note");
}

export function DocumentCard({
  document,
  onDelete,
}: {
  document: DocumentMeta;
  onDelete: (docId: string) => void;
}) {
  const kind = cardKind(document);
  const collaborators = document.collaborators?.length
    ? document.collaborators
    : [document.created_by];
  const visibleCollaborators = collaborators.slice(0, 3);
  const overflow = Math.max(0, collaborators.length - visibleCollaborators.length);

  return (
    <article className="group flex min-h-72 flex-col border-2 border-ink-primary bg-bg-panel p-5 shadow-brutalMd brutal-transition transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 hover:bg-bg-inset hover:shadow-brutalMd">
      <Link href={`/documents/${document.id}`} className="flex flex-1 flex-col">
        <div className="mb-5 flex items-start justify-between gap-3">
          <span className={`border-2 border-ink-primary px-3 py-1 font-display text-xs font-semibold uppercase ${badgeClasses[kind]}`}>
            {kind}
          </span>
          <div className="flex items-center gap-2">
            <Star
              size={20}
              className={document.starred ? "fill-accent-secondary text-accent-secondary" : "text-accent-secondary"}
            />
          </div>
        </div>

        {kind === "asset" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <FileArchive size={48} className="mb-4 text-ink-secondary" />
            <h2 className="font-display text-2xl font-bold">{document.title}</h2>
          </div>
        ) : (
          <>
            <h2 className="mb-3 font-display text-3xl font-bold leading-tight group-hover:underline">
              {document.title}
            </h2>
            {kind === "project" && typeof document.progress === "number" ? (
              <div className="mt-4 flex-1">
                <div className="h-3 w-full border-2 border-ink-primary bg-bg-inset">
                  <div
                    className="h-full bg-accent-primary"
                    style={{ width: `${document.progress}%` }}
                  />
                </div>
                <p className="mt-2 text-sm font-medium text-ink-secondary">
                  Progress: {document.progress}%
                </p>
              </div>
            ) : (
              <p className="flex-1 text-sm leading-6 text-ink-secondary">
                Last seq {document.last_seq}. Updated {new Date(document.updated_at).toLocaleString()}.
              </p>
            )}
          </>
        )}

        <div className="mt-6 border-t-2 border-ink-muted/50 pt-4">
          <div className="mb-3 flex flex-wrap gap-2">
            {(document.tags ?? []).slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="border-2 border-ink-primary bg-transparent px-2 py-1 text-xs font-medium uppercase"
              >
                #{tag}
              </span>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-ink-secondary">
              Last edited {new Date(document.updated_at).toLocaleDateString()}
            </span>
            <div className="flex -space-x-2">
              {visibleCollaborators.map((collaborator) => (
                <span
                  key={collaborator}
                  className="grid h-8 w-8 place-items-center border-2 border-ink-primary text-xs font-bold"
                  style={{ backgroundColor: colorForUser(collaborator) }}
                  title={collaborator}
                >
                  {initialsForUser(collaborator)}
                </span>
              ))}
              {overflow > 0 && (
                <span className="grid h-8 w-8 place-items-center border-2 border-ink-primary bg-bg-inset text-xs font-bold">
                  +{overflow}
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => onDelete(document.id)}
          aria-label={`Delete ${document.title}`}
          title="Delete"
          className="grid h-9 w-9 place-items-center border-2 border-ink-primary bg-accent-danger text-white shadow-brutalSm brutal-transition hover:-translate-y-0.5 hover:shadow-brutalMd"
        >
          <Trash2 size={17} />
        </button>
      </div>
    </article>
  );
}

export function CreateBoardCard({ onCreate }: { onCreate: () => void }) {
  return (
    <button
      type="button"
      onClick={onCreate}
      className="flex min-h-72 flex-col items-center justify-center border-2 border-dashed border-ink-primary bg-bg-inset p-6 text-center shadow-brutalMd brutal-transition hover:-translate-y-0.5 hover:bg-bg-panel hover:shadow-brutalMd"
    >
      <span className="mb-4 grid h-16 w-16 place-items-center border-2 border-dashed border-ink-primary">
        <Plus size={34} />
      </span>
      <span className="font-display text-2xl font-bold text-ink-secondary">
        Create new board
      </span>
      <span className="mt-2 max-w-48 text-sm text-ink-secondary">
        Start a fresh document or interactive whiteboard.
      </span>
    </button>
  );
}
