"use client";

import React, { useEffect, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { api } from "@/utils/api";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { SessionTimeoutListener } from "./SessionTimeoutListener";
import { Skeleton } from "@/components/ui/Skeleton";
import { Card } from "@/components/ui/Card";

export function AppShell({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [user, setUser] = useState(null);
  const [sidebarTags, setSidebarTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const isLoginPage = pathname === "/login";

  // Re-fetch user session and tags
  const fetchSessionAndData = async () => {
    try {
      if (isLoginPage) {
        setLoading(false);
        return;
      }
      
      // Fetch session
      const userData = await api.get("/auth/session");
      setUser(userData);
      
      // Fetch tags for sidebar distribution list
      const tagsData = await api.get("/tags");
      setSidebarTags(tagsData);
    } catch (e) {
      if (e.status === 401) {
        console.log("No active session found. Redirecting to login.");
      } else {
        console.warn("Session check failed. Redirecting to login...", e);
      }
      if (!isLoginPage) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionAndData();
  }, [pathname, searchParams]);

  // Monitor global Ctrl+K command palette keybindings
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      setLoading(true);
      await api.post("/auth/logout");
    } catch (e) {
      console.error(e);
    } finally {
      setUser(null);
      router.push("/login");
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          backgroundColor: "var(--bg-primary)",
          padding: "48px"
        }}
      >
        <Card style={{ width: "100%", maxWidth: "400px", padding: "32px", display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ textTransform: "uppercase", textAlign: "center", marginBottom: "8px" }}>Loading Session...</h2>
          <Skeleton height="24px" />
          <Skeleton height="60px" />
          <Skeleton height="40px" />
        </Card>
      </div>
    );
  }

  // If login page, don't wrap with navbar/sidebar
  if (isLoginPage) {
    return <SessionTimeoutListener>{children}</SessionTimeoutListener>;
  }

  // If not logged in and not on login page, we are redirecting, so don't render children
  if (!user) {
    return null;
  }

  return (
    <SessionTimeoutListener>
      <div>
        <Navbar
          user={user}
          onLogout={handleLogout}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        
        <div className="main-wrapper">
          <Sidebar tags={sidebarTags} />
          
          <main
            style={{
              flex: 1,
              marginLeft: "var(--sidebar-width)",
              padding: "32px",
              minHeight: "calc(100vh - var(--navbar-height))",
              backgroundColor: "var(--bg-primary)",
            }}
          >
            {children}
          </main>
        </div>

        <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
      </div>
    </SessionTimeoutListener>
  );
}
export default AppShell;
