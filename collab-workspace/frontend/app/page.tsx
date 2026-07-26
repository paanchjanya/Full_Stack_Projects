"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Generate a simple user ID if not present in localStorage
    let userId = localStorage.getItem("collab_user_id");
    if (!userId) {
      userId = "user_" + Math.random().toString(36).substring(2, 7);
      localStorage.setItem("collab_user_id", userId);
    }
    
    // Redirect to documents listing
    router.replace("/documents");
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-bg-canvas font-mono text-xs font-bold text-ink-secondary">
      INITIALISING COLLABORATION ENGINE...
    </div>
  );
}
