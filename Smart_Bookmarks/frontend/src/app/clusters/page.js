"use client";

import React, { useState, useEffect } from "react";
import { api } from "@/utils/api";
import { useToast } from "@/components/ui/Toast";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ClustersViewer() {
  const { showToast } = useToast();
  const [clusters, setClusters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reclustering, setReclustering] = useState(false);

  const fetchClusters = async () => {
    try {
      const data = await api.get("/clusters");
      setClusters(data || []);
    } catch (e) {
      showToast(e.message || "Failed to load clusters.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClusters();
  }, []);

  const handleTriggerRecluster = async () => {
    setReclustering(true);
    showToast("Re-clustering queued! Organizing bookmarks in background...", "info");
    
    try {
      await api.post("/clusters/recluster");
      showToast("Global re-clustering task started! Re-fetching shortly.", "success");
      
      // Delay fetching updated clusters to allow backend task execution
      setTimeout(() => {
        fetchClusters();
        setReclustering(false);
      }, 2000);
    } catch (e) {
      showToast(e.message || "Failed to trigger re-clustering.", "error");
      setReclustering(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        <h2 style={{ fontSize: "2rem", textTransform: "uppercase" }}>📁 Topic Clusters</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
          {[...Array(3)].map((_, i) => (
            <Card key={i}><Skeleton height="150px" /></Card>
          ))}
        </div>
      </div>
    );
  }

  // Format cluster name dynamically
  const formatClusterTitle = (cid) => {
    if (cid.startsWith("topic_")) {
      const word = cid.substring(6);
      return `${word.charAt(0).toUpperCase() + word.slice(1)} Group`;
    }
    return cid;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Title */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h2 style={{ fontSize: "2rem", textTransform: "uppercase", marginBottom: "4px" }}>
            📁 Similarity clusters
          </h2>
          <p style={{ color: "var(--text-secondary)" }}>
            Automatically clusters related reads by analyzing word vectors and Jaccard tag weights.
          </p>
        </div>
        <Button
          onClick={handleTriggerRecluster}
          disabled={reclustering}
          variant="cyan"
          style={{ boxShadow: "4px 4px 0px #1a1a1a" }}
        >
          {reclustering ? "Reorganizing..." : "⚡ Re-cluster All Reads"}
        </Button>
      </div>

      {clusters.length === 0 ? (
        <EmptyState
          title="No Topic Clusters Structured"
          description="Once you have saved a few bookmarks, the system will automatically group related articles together into structured topics."
        />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
          {clusters.map((cluster, idx) => {
            const hasBookmarks = cluster.bookmarks && cluster.bookmarks.length > 0;
            if (!hasBookmarks) return null;
            
            const colorPalette = ["yellow", "cyan", "green", "pink", "purple", "orange", "blue"];
            const headerColor = colorPalette[idx % colorPalette.length];

            return (
              <Card
                key={cluster.cluster_id}
                style={{
                  padding: 0,
                  display: "flex",
                  flexDirection: "column",
                  overflow: "hidden"
                }}
              >
                {/* Cluster header block */}
                <div
                  style={{
                    backgroundColor: `var(--color-${headerColor})`,
                    padding: "16px",
                    borderBottom: "var(--brutalist-border)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}
                >
                  <h3 style={{ textTransform: "uppercase", margin: 0, fontSize: "1.1rem" }}>
                    📂 {formatClusterTitle(cluster.cluster_id)}
                  </h3>
                  <Badge color="white">{cluster.count} articles</Badge>
                </div>

                {/* Bookmarks inside cluster */}
                <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  {cluster.bookmarks.map((b) => (
                    <div
                      key={b.id}
                      style={{
                        padding: "10px",
                        border: "2px solid #1a1a1a",
                        borderRadius: "4px",
                        backgroundColor: "var(--bg-primary)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "6px"
                      }}
                    >
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          fontWeight: "700",
                          fontSize: "0.95rem",
                          textDecoration: "underline",
                          color: "var(--text-primary)",
                          lineHeight: "1.2"
                        }}
                      >
                        {b.title}
                      </a>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.75rem" }}>
                        <span style={{ color: "var(--text-secondary)" }}>
                          {b.url.split("://")[1].split("/")[0]}
                        </span>
                        <Badge color={b.read_status === "unread" ? "green" : "white"} style={{ border: "1px solid #1a1a1a", fontSize: "0.65rem" }}>
                          {b.read_status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
