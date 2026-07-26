"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api } from "@/utils/api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 Minutes
const WARNING_TIMEOUT_MS = 14 * 60 * 1000; // 14 Minutes (Show warning 1 minute before)

export function SessionTimeoutListener({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [showWarning, setShowWarning] = useState(false);
  const [countdown, setCountdown] = useState(60);
  
  const warnTimerRef = useRef(null);
  const logoutTimerRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const lastActivityRef = useRef(Date.now());

  // Don't monitor activity on the login page
  const isLoginPage = pathname === "/login";

  const handleLogout = async () => {
    try {
      // Clear timers
      clearAllTimers();
      
      // Perform backend session destruction
      await api.post("/auth/logout");
    } catch (e) {
      console.error("Logout failed:", e);
    } finally {
      setShowWarning(false);
      router.push("/login");
    }
  };

  const clearAllTimers = () => {
    if (warnTimerRef.current) clearTimeout(warnTimerRef.current);
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
  };

  const resetTimer = () => {
    if (isLoginPage) return;
    
    lastActivityRef.current = Date.now();
    
    // Close warning if active
    if (showWarning) {
      setShowWarning(false);
    }
    
    clearAllTimers();
    
    // Set warning timeout
    warnTimerRef.current = setTimeout(() => {
      triggerWarning();
    }, WARNING_TIMEOUT_MS);

    // Set absolute idle timeout
    logoutTimerRef.current = setTimeout(() => {
      handleLogout();
    }, IDLE_TIMEOUT_MS);
  };

  const triggerWarning = () => {
    setShowWarning(true);
    setCountdown(60);
    
    // Count down every second
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownIntervalRef.current);
          handleLogout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Event handlers to reset idle state on user actions
  useEffect(() => {
    if (isLoginPage) {
      clearAllTimers();
      return;
    }

    const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click"];
    
    // Set up initial timers
    resetTimer();

    const handleUserActivity = () => {
      // Rate limit reset timer to run at most once every 2 seconds for performance
      if (Date.now() - lastActivityRef.current > 2000) {
        resetTimer();
      }
    };

    events.forEach((event) => {
      window.addEventListener(event, handleUserActivity);
    });

    // Enforce logout on tab/window close
    const handleWindowClose = () => {
      // Use sendBeacon to execute a synchronous-like background request on close (OWASP recommendation)
      const url = "http://localhost:8000/api/v1/auth/logout";
      if (navigator.sendBeacon) {
        navigator.sendBeacon(url);
      }
    };
    window.addEventListener("beforeunload", handleWindowClose);

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, handleUserActivity);
      });
      window.removeEventListener("beforeunload", handleWindowClose);
      clearAllTimers();
    };
  }, [pathname]);

  const keepSessionAlive = () => {
    resetTimer();
    setShowWarning(false);
  };

  return (
    <>
      {children}
      
      {/* OWASP idle timeout modal popup alert */}
      <Modal
        isOpen={showWarning}
        onClose={keepSessionAlive}
        title="Session Inactivity Warning"
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <p style={{ fontSize: "1.1rem" }}>
            You have been inactive for a while. For your security, you will be logged out automatically in:
          </p>
          <div
            style={{
              fontSize: "2.5rem",
              fontWeight: "700",
              textAlign: "center",
              padding: "16px",
              border: "var(--brutalist-border)",
              backgroundColor: "var(--color-pink)",
              color: "var(--color-white)",
              boxShadow: "3px 3px 0px var(--shadow-primary)",
              borderRadius: "var(--brutalist-radius)",
            }}
          >
            {countdown} seconds
          </div>
          <p style={{ fontSize: "0.9rem", color: "var(--text-secondary)", textAlign: "center" }}>
            Move your mouse or press any key to extend your session.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginTop: "12px" }}>
            <Button onClick={handleLogout} variant="white">
              Log Out
            </Button>
            <Button onClick={keepSessionAlive} variant="yellow">
              Stay Logged In
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
