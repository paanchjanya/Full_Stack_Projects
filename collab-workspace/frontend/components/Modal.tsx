import React from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 18px blurred modal backdrop per specs */}
      <div
        className="fixed inset-0 bg-ink-primary/40 backdrop-blur-[18px] transition-opacity"
        onClick={onClose}
      />
      
      {/* Sharp modal body, zero-radius, no soft shadow */}
      <div className="relative w-full max-w-md border-2 border-ink-primary bg-bg-panel p-6 shadow-[4px_4px_0px_0px_var(--color-ink-primary)] z-10 animate-[scaleUp_250ms_cubic-bezier(0.16,1,0.3,1)]">
        <div className="mb-4 flex items-center justify-between border-b-2 border-ink-primary pb-3">
          <h3 className="font-display text-xl font-bold uppercase tracking-tight text-ink-primary">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="border-2 border-ink-primary p-1 bg-bg-panel hover:bg-bg-inset transition-colors duration-200"
            aria-label="Close modal"
          >
            <X size={16} className="text-ink-primary" />
          </button>
        </div>
        
        <div className="text-ink-secondary font-sans text-sm font-medium leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  );
};
