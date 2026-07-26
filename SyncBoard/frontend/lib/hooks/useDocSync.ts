"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { colorForUser } from "@/lib/avatar";
import { docReducer, emptyDocumentState, stateFromSnapshot } from "@/lib/state/docReducer";
import type {
  Collaborator,
  ConnectionStatus,
  DocumentState,
  Operation,
  OperationMessage,
  ServerMessage,
  SyncInitMessage,
} from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
const WS_BASE = process.env.NEXT_PUBLIC_WS_BASE_URL ?? "ws://localhost:8000";

function operationFromMessage(message: OperationMessage): Operation {
  if ("operation" in message) {
    return message.operation;
  }

  const { type: _type, ...operation } = message;
  return operation;
}

export function useDocSync(docId: string, userId: string) {
  const [state, setState] = useState<DocumentState>(emptyDocumentState);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting");
  const [collaborators, setCollaborators] = useState<Record<string, Collaborator>>({});
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const manuallyClosedRef = useRef(false);
  const pendingOperationsRef = useRef<Operation[]>([]);

  const applyOperation = useCallback((operation: Operation) => {
    if (operation.op_type === "presence" || operation.op_type === "cursor_move") {
      if (!operation.user_id || operation.user_id === userId) {
        return;
      }

      setCollaborators((current) => ({
        ...current,
        [operation.user_id]: {
          user_id: operation.user_id,
          cursor: operation.payload.cursor,
          last_active: String(operation.payload.last_active ?? new Date().toISOString()),
          color: colorForUser(operation.user_id),
        },
      }));
      return;
    }

    setState((current) => docReducer(current, operation));
  }, [userId]);

  const hydrateFromDocument = useCallback(async () => {
    const response = await fetch(`${API_BASE}/documents/${docId}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Could not fetch latest document snapshot");
    }

    const document = await response.json();
    let nextState: DocumentState = {
      ...stateFromSnapshot(document.snapshot?.state),
      lastSeq: document.last_seq ?? document.snapshot?.last_seq ?? 0,
    };

    for (const pendingOperation of pendingOperationsRef.current) {
      nextState = docReducer(nextState, pendingOperation);
    }

    setState(nextState);
  }, [docId]);

  const handleSyncInit = useCallback((message: SyncInitMessage) => {
    let hydrated: DocumentState = {
      ...stateFromSnapshot(message.snapshot?.state),
      lastSeq: message.snapshot?.last_seq ?? 0,
    };

    for (const operation of message.operations ?? []) {
      hydrated = docReducer(hydrated, operation);
    }

    let nextState = { ...hydrated, lastSeq: message.last_seq ?? hydrated.lastSeq };
    for (const pendingOperation of pendingOperationsRef.current) {
      nextState = docReducer(nextState, pendingOperation);
    }

    setState(nextState);
  }, []);

  const flushPendingOperations = useCallback(() => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    for (const operation of pendingOperationsRef.current) {
      socket.send(JSON.stringify({
        op_type: operation.op_type,
        payload: operation.payload,
        user_id: userId,
      }));
    }
  }, [userId]);

  const connect = useCallback(async () => {
    if (!docId || !userId) {
      return;
    }

    if (reconnectAttemptRef.current > 0) {
      setConnectionStatus("reconnecting");
      try {
        await hydrateFromDocument();
      } catch {
        // The WebSocket sync_init remains the source of truth if this prefetch fails.
      }
    } else {
      setConnectionStatus("connecting");
    }

    const socket = new WebSocket(
      `${WS_BASE}/ws/${encodeURIComponent(docId)}?user_id=${encodeURIComponent(userId)}`,
    );
    socketRef.current = socket;

    socket.onopen = () => {
      reconnectAttemptRef.current = 0;
      setConnectionStatus("open");
      socket.send(JSON.stringify({
        op_type: "presence",
        payload: { last_active: new Date().toISOString() },
        user_id: userId,
      }));
      flushPendingOperations();
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as ServerMessage;
      if (message.type === "sync_init") {
        handleSyncInit(message);
        return;
      }

      if (message.type === "operation") {
        applyOperation(operationFromMessage(message));
        return;
      }

      if (message.type === "ack") {
        if (message.op_type !== "presence" && message.op_type !== "cursor_move") {
          pendingOperationsRef.current.shift();
        }
        return;
      }

      if (message.type === "user_left") {
        setCollaborators((current) => {
          const { [message.user_id]: _left, ...remaining } = current;
          return remaining;
        });
      }
    };

    socket.onclose = () => {
      if (manuallyClosedRef.current) {
        setConnectionStatus("closed");
        return;
      }

      setConnectionStatus("reconnecting");
      reconnectAttemptRef.current += 1;
      const delay = Math.min(8000, 500 * 2 ** (reconnectAttemptRef.current - 1));
      reconnectTimerRef.current = window.setTimeout(() => {
        void connect();
      }, delay);
    };

    socket.onerror = () => {
      socket.close();
    };
  }, [applyOperation, docId, flushPendingOperations, handleSyncInit, hydrateFromDocument, userId]);

  useEffect(() => {
    manuallyClosedRef.current = false;
    void connect();

    return () => {
      manuallyClosedRef.current = true;
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      socketRef.current?.close();
    };
  }, [connect]);

  const sendOperation = useCallback((operation: Omit<Operation, "doc_id" | "user_id">) => {
    const optimisticOperation: Operation = {
      ...operation,
      doc_id: docId,
      user_id: userId,
      client_id:
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `client-${Date.now()}`,
      pending: true,
    };

    applyOperation(optimisticOperation);

    const outgoing = {
      op_type: operation.op_type,
      payload: operation.payload,
      user_id: userId,
    };

    if (operation.op_type !== "presence" && operation.op_type !== "cursor_move") {
      pendingOperationsRef.current.push(optimisticOperation);
    }

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify(outgoing));
    }
  }, [applyOperation, docId, userId]);

  return useMemo(
    () => ({
      state,
      sendOperation,
      connectionStatus,
      collaborators,
    }),
    [collaborators, connectionStatus, sendOperation, state],
  );
}
