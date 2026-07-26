import { useEffect, useState, useRef, useCallback } from "react";
import { DocumentState, Operation, Collaborator } from "../types";
import { docReducer } from "../state/docReducer";

const ACCENT_COLORS = [
  "#0E7C66", // Teal
  "#1B4DFF", // Electric Blue
  "#E24B4A", // Red
  "#EF9F27", // Amber
  "#6B21A8", // Purple
];

export function useDocSync(docId: string, userId: string) {
  const [state, setState] = useState<DocumentState>({ last_seq: 0, data: {} });
  const [connectionStatus, setConnectionStatus] = useState<"connecting" | "open" | "reconnecting" | "closed">("connecting");
  const [collaborators, setCollaborators] = useState<Record<string, Collaborator>>({});
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectDelayRef = useRef(500);
  const pendingOpsRef = useRef<Map<string, Operation>>(new Map());

  // Fetch the latest state from REST API on reconnect
  const fetchLatestState = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:8000/documents/${docId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.snapshot) {
          setState({
            last_seq: data.snapshot.last_seq || 0,
            data: data.snapshot.data || {},
          });
        } else {
          setState({ last_seq: data.last_seq || 0, data: {} });
        }
      }
    } catch (err) {
      console.error("Failed to fetch document state during reconnect:", err);
    }
  }, [docId]);

  const connect = useCallback(() => {
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const wsUrl = `ws://localhost:8000/ws/${docId}?user_id=${userId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
      setConnectionStatus("open");
      reconnectDelayRef.current = 500; // Reset reconnect delay on successful connection
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        if (message.type === "sync_init") {
          // Hydrate local state from snapshot
          if (message.snapshot) {
            setState({
              last_seq: message.snapshot.last_seq || 0,
              data: message.snapshot.data || {},
            });
          } else {
            setState({ last_seq: message.last_seq || 0, data: {} });
          }
        } else if (message.type === "operation") {
          const op = message as Operation;
          const { op_type, user_id, payload, seq } = op;

          if (op_type === "presence" || op_type === "cursor_move") {
            // Generate user color based on hash of user_id
            const colorIndex = Math.abs(
              user_id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
            ) % ACCENT_COLORS.length;
            
            setCollaborators((prev) => {
              const current = prev[user_id] || {
                user_id,
                last_active: Date.now(),
                status: "joined",
                color: ACCENT_COLORS[colorIndex],
              };
              
              const updatedPayload = payload || {};
              return {
                ...prev,
                [user_id]: {
                  ...current,
                  status: op_type === "presence" && updatedPayload.status === "left" ? "left" : "active",
                  cursor_x: op_type === "cursor_move" ? updatedPayload.x : current.cursor_x,
                  cursor_y: op_type === "cursor_move" ? updatedPayload.y : current.cursor_y,
                  last_active: Date.now(),
                },
              };
            });
          } else {
            // Apply document updates
            const clientId = payload.clientId;

            if (user_id === userId) {
              // If it's our own operation echoed back from the server
              if (clientId && pendingOpsRef.current.has(clientId)) {
                // Reconcile: update our sequence number and remove from pending queue
                setState((prev) => ({
                  ...prev,
                  last_seq: seq !== undefined ? Math.max(prev.last_seq, seq) : prev.last_seq,
                }));
                pendingOpsRef.current.delete(clientId);
              }
            } else {
              // Apply remote operation from collaborator
              setState((prev) => docReducer(prev, op));
            }
          }
        }
      } catch (err) {
        console.error("Error processing incoming WebSocket message:", err);
      }
    };

    ws.onclose = () => {
      console.log("WebSocket connection closed.");
      setConnectionStatus("closed");
      
      const delay = reconnectDelayRef.current;
      console.log(`Attempting reconnect in ${delay}ms...`);
      setConnectionStatus("reconnecting");
      
      setTimeout(async () => {
        reconnectDelayRef.current = Math.min(reconnectDelayRef.current * 2, 8000);
        await fetchLatestState(); // Pull full state before opening socket to avoid gaps
        connect();
      }, delay);
    };

    ws.onerror = () => {
      console.warn("WebSocket connection error encountered.");
    };
  }, [docId, userId, fetchLatestState]);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  const sendOperation = useCallback((op: Omit<Operation, "doc_id" | "user_id">) => {
    // If it's a cursor move, bypass state changes and pending list entirely
    if (op.op_type === "cursor_move") {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          doc_id: docId,
          user_id: userId,
          op_type: op.op_type,
          payload: op.payload,
        }));
      }
      return;
    }

    const clientId = Math.random().toString(36).substring(2, 11);
    
    // Inject clientId into the payload so we can identify our echoed messages
    const payloadWithClientId = {
      ...op.payload,
      clientId,
    };

    const fullOp: Operation = {
      doc_id: docId,
      user_id: userId,
      op_type: op.op_type,
      payload: payloadWithClientId,
      clientId,
    };

    // 1. Optimistic Update: Apply directly to local state
    setState((prev) => docReducer(prev, fullOp));

    // 2. Track as pending to reconcile upon server reply
    pendingOpsRef.current.set(clientId, fullOp);

    // 3. Send over the active connection
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        doc_id: fullOp.doc_id,
        user_id: fullOp.user_id,
        op_type: fullOp.op_type,
        payload: fullOp.payload,
      }));
    }
  }, [docId, userId]);

  return {
    state,
    sendOperation,
    connectionStatus,
    collaborators,
  };
}
