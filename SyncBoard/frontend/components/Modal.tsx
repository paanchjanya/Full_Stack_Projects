import type { ReactNode } from "react";
import { Button } from "@/components/Button";

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink-primary/35 p-6 backdrop-blur-[18px]">
      <section className="w-full max-w-lg border-2 border-ink-primary bg-bg-panel p-6 shadow-brutalMd">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <Button type="button" onClick={onClose}>
            Close
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}
