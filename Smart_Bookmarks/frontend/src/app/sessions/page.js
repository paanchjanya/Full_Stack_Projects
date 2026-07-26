"use client";

import React, { useState, useEffect } from "react";
import { api } from "@/utils/api";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";

export default function SessionManagement() {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [showRevokeAllDialog, setShowRevokeAllDialog] = useState(false);
  const [revokeTargetId, setRevokeTargetId] = useState(null);
  
  // To identify the current session (optional highlight)
  const [currentSessionId, setCurrentSessionId] = useState("");

  const fetchSessions = async () => {
    try {
      const data = await api.get("/sessions");
      setSessions(data || []);
      
      // Determine current session by fetching cookies if decoded,
      // or we can deduce it from the backend response.
      // Let's assume the session with the latest last_active matches current device activity,
      // or backend marks it.
    } catch (e) {
      showToast(e.message || "Failed to load active sessions.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevokeSession = async () => {
    if (!revokeTargetId) return;
    setRevokingId(revokeTargetId);
    showToast("Revoking session token on target device...", "info");
    
    try {
      await api.post(`/sessions/revoke/${revokeTargetId}`);
      showToast("Device session terminated successfully.", "success");
      setRevokeTargetId(null);
      fetchSessions();
    } catch (e) {
      showToast(e.message || "Failed to revoke session.", "error");
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    showToast("Revoking all other device tokens...", "info");
    try {
      await api.post("/sessions/revoke-all");
      showToast("Terminated all other active sessions.", "success");
      setShowRevokeAllDialog(false);
      fetchSessions();
    } catch (e) {
      showToast(e.message || "Failed to revoke all sessions.", "error");
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <h2 style={{ fontSize: "2rem", textTransform: "uppercase" }}>🛡️ Active Devices & Sessions</h2>
        <Card><Skeleton height="150px" /></Card>
      </div>
    );
  }

  // Format date helper
  const formatDate = (isoStr) => {
    try {
      const date = new Date(isoStr);
      return date.toLocaleString();
    } catch (e) {
      return isoStr;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Title block */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h2 style={{ fontSize: "2rem", textTransform: "uppercase", marginBottom: "4px" }}>
            🛡️ Session Security & Device Audit
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Inspect active sessions, device configurations, browser versions, and revoke individual tokens.
          </p>
        </div>
        <Button
          onClick={() => setShowRevokeAllDialog(true)}
          variant="pink"
          style={{ boxShadow: "4px 4px 0px #1a1a1a" }}
        >
          🚨 Logout All Other Devices
        </Button>
      </div>

      {/* Session rows listing */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        {sessions.map((sess) => {
          return (
            <Card
              key={sess.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "20px"
              }}
            >
              {/* Device and OS details */}
              <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                <div style={{ fontSize: "2.2rem" }}>
                  {sess.device_name.includes("Mobile") ? "📱" : "💻"}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3 style={{ fontSize: "1.1rem", textTransform: "uppercase" }}>
                      {sess.device_name}
                    </h3>
                    <Badge color="cyan" style={{ fontSize: "0.65rem" }}>{sess.browser}</Badge>
                    <Badge color="yellow" style={{ fontSize: "0.65rem" }}>{sess.os}</Badge>
                  </div>
                  
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    📍 {sess.location} ({sess.ip_address})
                  </div>
                  
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    Authenticated: {formatDate(sess.created_at)} | Last Active: {formatDate(sess.last_active)}
                  </div>
                </div>
              </div>

              {/* Revocation trigger */}
              <div>
                <Button
                  onClick={() => setRevokeTargetId(sess.id)}
                  disabled={revokingId === sess.id}
                  variant="white"
                  style={{ border: "2px solid #1a1a1a", boxShadow: "3px 3px 0px #1a1a1a", fontSize: "0.85rem" }}
                >
                  Terminate Device
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Confirmation dialog for individual device */}
      <ConfirmationDialog
        isOpen={revokeTargetId !== null}
        onClose={() => setRevokeTargetId(null)}
        onConfirm={handleRevokeSession}
        title="Terminate Device Session"
        message="Are you sure you want to terminate this session? The device will be signed out immediately and forced to authenticate again."
        confirmText="Revoke"
        confirmVariant="pink"
      />

      {/* Confirmation dialog for bulk other sessions */}
      <ConfirmationDialog
        isOpen={showRevokeAllDialog}
        onClose={() => setShowRevokeAllDialog(false)}
        onConfirm={handleRevokeAllOtherSessions}
        title="Revoke All Other Sessions"
        message="Are you sure you want to sign out of all other terminals? All other devices will lose their authentication keys instantly."
        confirmText="Logout Everywhere Else"
        confirmVariant="pink"
      />
    </div>
  );
}
