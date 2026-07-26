"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "collab_user_id";

export function useUserId() {
  const [userId, setUserId] = useState<string>("");

  useEffect(() => {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing) {
      setUserId(existing);
      return;
    }

    const generated =
      typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `user-${Date.now()}`;
    window.localStorage.setItem(STORAGE_KEY, generated);
    setUserId(generated);
  }, []);

  return userId;
}
