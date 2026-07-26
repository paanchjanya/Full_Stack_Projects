"use client";

import { Copy, Link2, X } from "lucide-react";

export function ShareModal({
  title,
  activeCollaborators,
  onClose,
}: {
  title: string;
  activeCollaborators: number;
  onClose: () => void;
}) {
  async function copyLink() {
    await navigator.clipboard?.writeText(window.location.href);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/40 p-4 backdrop-blur-[18px]">
      <section className="relative w-full max-w-xl border-2 border-ink-primary bg-bg-panel p-8 shadow-[8px_8px_0_#0B1F1A]">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid h-9 w-9 place-items-center text-ink-secondary hover:bg-bg-inset"
          aria-label="Close share modal"
        >
          <X size={22} />
        </button>
        <h2 className="font-display text-3xl font-bold">Share "{title}"</h2>
        <p className="mt-2 max-w-md text-ink-secondary">
          Invite people to collaborate on this document with different permissions.
        </p>
        <label className="mt-8 block text-sm font-bold uppercase tracking-wide">
          Email addresses
          <input
            className="mt-2 w-full border-2 border-ink-primary bg-bg-panel p-4 text-base font-normal outline-none focus:border-accent-secondary"
            placeholder="Add emails, separated by commas..."
          />
        </label>
        <div className="my-7 flex items-center justify-between border-b-2 border-bg-inset pb-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center border-2 border-ink-primary bg-accent-secondary text-white">
              <Link2 size={20} />
            </span>
            <div>
              <p className="font-bold">Anyone with the link</p>
              <p className="text-sm text-ink-secondary">Can view and comment</p>
            </div>
          </div>
          <button className="font-bold text-accent-secondary" type="button">
            Edit
          </button>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <button
            type="button"
            onClick={() => void copyLink()}
            className="flex flex-1 items-center justify-center gap-2 border-2 border-ink-primary bg-bg-panel px-6 py-4 font-bold shadow-brutalMd brutal-transition hover:-translate-y-0.5"
          >
            <Copy size={18} />
            Copy Link
          </button>
          <button
            type="button"
            onClick={onClose}
            className="border-2 border-ink-primary bg-accent-primary px-8 py-4 font-bold text-white shadow-brutalMd brutal-transition hover:-translate-y-0.5"
          >
            Done
          </button>
        </div>
        <div className="absolute -bottom-12 left-0 border-2 border-ink-primary bg-[#FFDAD6] px-3 py-2 text-sm font-medium shadow-brutalSm">
          {activeCollaborators} collaborators active
        </div>
      </section>
    </div>
  );
}
