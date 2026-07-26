"use client";

import React from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Are you sure?",
  message = "This action cannot be undone.",
  confirmText = "Delete",
  confirmVariant = "pink"
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <p style={{ fontSize: "1.1rem" }}>{message}</p>
        
        <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "8px" }}>
          <Button onClick={onClose} variant="white">
            Cancel
          </Button>
          <Button onClick={onConfirm} variant={confirmVariant}>
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
