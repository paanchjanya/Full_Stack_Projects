"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Bell, Search, User, Check, X } from "lucide-react";

export default function TopBar() {
  const router = useRouter();
  const {
    currentUser,
    setCurrentUser,
    searchQuery,
    setSearchQuery,
    notifications,
    setNotifications,
    triggerRefresh,
    refreshTrigger,
  } = useAppStore();

  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  const userDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);

  // Click outside handlers
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userDropdownRef.current && !userDropdownRef.current.contains(event.target as Node)) {
        setShowUserDropdown(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial profile & mock users
  useEffect(() => {
    fetch("/api/auth")
      .then((res) => res.json())
      .then((data) => {
        if (data.users) {
          setAllUsers(data.users);
        }
      });

    fetch("/api/notifications")
      .then((res) => {
        if (res.ok) return res.json();
        return [];
      })
      .then((data) => {
        if (Array.isArray(data)) setNotifications(data);
      });
  }, [refreshTrigger, setNotifications]);

  useEffect(() => {
    fetch("/api/workspaces")
      .then((res) => res.json())
      .then(() => {
        fetch("/api/auth")
          .then((res) => res.json())
          .then((authData) => {
            const userCookie = document.cookie
              .split("; ")
              .find((row) => row.startsWith("userId="));
            const activeId = userCookie ? userCookie.split("=")[1] : authData.users?.[0]?.id;
            if (activeId && authData.users) {
              const active = authData.users.find((u: any) => u.id === activeId);
              if (active) setCurrentUser(active);
            }
          });
      });
  }, [setCurrentUser]);

  const handleSwitchUser = async (userId: string) => {
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        setShowUserDropdown(false);
        triggerRefresh();
        router.refresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        triggerRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
      });
      if (res.ok) {
        triggerRefresh();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="h-16 border-b-2 border-border-dark bg-surface px-6 flex items-center justify-between font-sans relative shrink-0">
      
      {/* Left Search Bar with Reserved Command Palette shortcut */}
      <div className="w-80 relative flex items-center">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary-text">
          <Search className="h-4.5 w-4.5" />
        </span>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search... (Ctrl + K)"
          className="w-full brutalist-input brutalist-search-input text-xs focus-ring"
        />
        {/* Command Palette Indicator (Reserved Future Feature) */}
        <kbd className="absolute right-2 px-1.5 py-0.5 border border-border-dark text-[9px] font-mono rounded bg-background uppercase font-bold text-secondary-text select-none pointer-events-none">
          Ctrl K
        </kbd>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Real-time Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 border border-border-dark bg-background rounded text-[10px] font-mono font-bold tracking-tight">
          <span className="w-2.5 h-2.5 rounded-full bg-success-accent animate-pulse" />
          <span>LIVE ENGINE</span>
        </div>

        {/* Notifications Center */}
        <div className="relative" ref={notifDropdownRef}>
          <button
            onClick={() => setShowNotifDropdown(!showNotifDropdown)}
            className="p-2 border-2 border-border-dark bg-card-bg hover:bg-background rounded brutalist-shadow-sm transition-all active:translate-y-[1px] active:shadow-none relative cursor-pointer"
            title="Notifications"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-danger-accent text-white font-mono text-[9px] font-black flex items-center justify-center rounded-full border-2 border-border-dark">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2 w-80 bg-card-bg brutalist-border brutalist-shadow-lg z-50 text-sm rounded">
              <div className="p-3 border-b-2 border-border-dark flex items-center justify-between font-mono bg-background">
                <span className="font-bold uppercase tracking-tight text-xs">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-[10px] hover:underline text-primary-accent font-black uppercase"
                  >
                    Clear All
                  </button>
                )}
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-border-dark/10">
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 transition-colors ${n.read ? "bg-card-bg" : "bg-background/40 font-medium"}`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-bold text-xs text-foreground uppercase tracking-tight">{n.title}</p>
                          <p className="text-[11px] text-secondary-text mt-0.5">{n.description}</p>
                          <span className="text-[9px] text-secondary-text font-mono mt-1.5 block">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {!n.read && (
                          <button
                            onClick={() => markNotificationRead(n.id)}
                            className="p-1 hover:bg-background border border-border-dark rounded"
                            title="Mark as read"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-6 text-center text-xs text-secondary-text font-mono">
                    No notifications.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Switcher (Profile) */}
        <div className="relative" ref={userDropdownRef}>
          <button
            onClick={() => setShowUserDropdown(!showUserDropdown)}
            className="flex items-center gap-2 px-3 py-1.5 border-2 border-border-dark bg-card-bg hover:bg-background rounded brutalist-shadow-sm font-sans font-bold text-xs transition-all cursor-pointer"
          >
            {currentUser?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentUser.image}
                alt={currentUser.name}
                className="w-4.5 h-4.5 rounded-full border border-border-dark shrink-0"
              />
            ) : (
              <User className="h-4 w-4" />
            )}
            <span className="max-w-[100px] truncate">{currentUser?.name || "Signing In..."}</span>
          </button>

          {showUserDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-card-bg brutalist-border brutalist-shadow-lg z-50 text-xs rounded">
              <div className="p-2.5 border-b-2 border-border-dark bg-background font-mono text-[10px] font-bold uppercase tracking-wider text-secondary-text">
                Switch Session User
              </div>
              <div className="p-1.5 space-y-0.5">
                {allUsers.map((u) => {
                  const isCurrent = u.id === currentUser?.id;
                  return (
                    <button
                      key={u.id}
                      onClick={() => handleSwitchUser(u.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-left font-semibold rounded transition-colors ${
                        isCurrent
                          ? "bg-primary-accent text-white"
                          : "hover:bg-background text-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {u.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={u.image}
                            alt={u.name}
                            className="w-4.5 h-4.5 rounded-full border border-border-dark shrink-0"
                          />
                        )}
                        <span className="truncate">{u.name}</span>
                      </div>
                      {isCurrent && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
