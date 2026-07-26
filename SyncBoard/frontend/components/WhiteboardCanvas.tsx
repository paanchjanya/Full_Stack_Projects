"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RemoteCursor } from "@/components/RemoteCursor";
import { Toolbar, type WhiteboardTool } from "@/components/Toolbar";
import { colorForUser, initialsForUser } from "@/lib/avatar";
import type { Collaborator, CursorPosition, DocumentState, Operation, ShapeData } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
const COLORS = ["#F5DD5D", "#6DE35C", "#89D7EE", "#E98DC8", "#F05252"];
const STICKY_COLORS = ["#F5D949", "#F5A9C8", "#A9D9F5"];
const CANVAS_WIDTH = 6000;
const CANVAS_HEIGHT = 4000;

type DragState =
  | { kind: "move"; id: string; offsetX: number; offsetY: number }
  | { kind: "resize"; id: string; startX: number; startY: number; startWidth: number; startHeight: number }
  | null;

export function WhiteboardCanvas({
  docId,
  state,
  collaborators,
  sendOperation,
}: {
  docId: string;
  state: DocumentState;
  collaborators: Record<string, Collaborator>;
  sendOperation: (operation: Omit<Operation, "doc_id" | "user_id">) => void;
}) {
  const [activeTool, setActiveTool] = useState<WhiteboardTool>("select");
  const [localShapes, setLocalShapes] = useState<Record<string, ShapeData>>({});
  const [dragState, setDragState] = useState<DragState>(null);
  const [draftPath, setDraftPath] = useState<CursorPosition[] | null>(null);
  const [strokeColor, setStrokeColor] = useState(COLORS[0]);
  const [stickyColor, setStickyColor] = useState(STICKY_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState(8);
  const [textOnlyHighlight, setTextOnlyHighlight] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const lastCursorSentAt = useRef(0);
  const erasedIdsRef = useRef<Set<string>>(new Set());

  const shapes = useMemo(
    () => ({ ...state.shapes, ...localShapes }),
    [localShapes, state.shapes],
  );

  const saveBoard = useCallback(async () => {
    setSaveStatus("saving");
    const response = await fetch(`${API_BASE}/documents/${docId}/collapse`, {
      method: "POST",
    });

    if (!response.ok) {
      setSaveStatus("error");
      return;
    }

    setSaveStatus("saved");
    window.setTimeout(() => setSaveStatus("idle"), 1500);
  }, [docId]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveBoard();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [saveBoard]);

  function pointFromEvent(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function sendCursor(point: CursorPosition) {
    const now = Date.now();
    if (now - lastCursorSentAt.current <= 100) {
      return;
    }

    lastCursorSentAt.current = now;
    sendOperation({
      op_type: "cursor_move",
      payload: {
        cursor: point,
        last_active: new Date().toISOString(),
      },
    });
  }

  function addShape(point: CursorPosition) {
    if (activeTool !== "rect" && activeTool !== "sticky") {
      return;
    }

    const id = crypto.randomUUID();
    const rotation = activeTool === "sticky"
      ? (Math.random() > 0.5 ? 1 : -1) * (1 + Math.random() * 2)
      : 0;
    sendOperation({
      op_type: "move",
      payload: {
        id,
        type: activeTool,
        x: point.x,
        y: point.y,
        width: activeTool === "sticky" ? 200 : 240,
        height: activeTool === "sticky" ? 150 : 130,
        rotation,
        content: activeTool === "sticky" ? "New sticky" : "",
        color: activeTool === "sticky" ? stickyColor : "#FFFFFF",
        pinned: activeTool === "sticky",
        author_id: "local",
        author_name: "You",
      },
    });
    setActiveTool("select");
  }

  function distanceToSegment(point: CursorPosition, start: CursorPosition, end: CursorPosition) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    if (dx === 0 && dy === 0) {
      return Math.hypot(point.x - start.x, point.y - start.y);
    }

    const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
    const projection = {
      x: start.x + t * dx,
      y: start.y + t * dy,
    };
    return Math.hypot(point.x - projection.x, point.y - projection.y);
  }

  function pathContainsPoint(shape: ShapeData, point: CursorPosition) {
    const points = shape.points ?? [];
    const threshold = Math.max(14, (shape.strokeWidth ?? 6) / 2 + 8);

    for (let index = 1; index < points.length; index += 1) {
      if (distanceToSegment(point, points[index - 1], points[index]) <= threshold) {
        return true;
      }
    }

    return false;
  }

  function eraseAt(point: CursorPosition) {
    const orderedShapes = Object.values(shapes).reverse();
    const hit = orderedShapes.find((shape) => {
      if (erasedIdsRef.current.has(shape.id)) {
        return false;
      }

      if (shape.type === "path") {
        return pathContainsPoint(shape, point);
      }

      return (
        point.x >= shape.x &&
        point.x <= shape.x + shape.width &&
        point.y >= shape.y &&
        point.y <= shape.y + shape.height
      );
    });

    if (!hit) {
      return;
    }

    erasedIdsRef.current.add(hit.id);
    sendOperation({ op_type: "delete", payload: { id: hit.id } });
  }

  function finishPath() {
    if (!draftPath || draftPath.length < 2) {
      setDraftPath(null);
      return;
    }

    sendOperation({
      op_type: "move",
      payload: {
        id: crypto.randomUUID(),
        type: "path",
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        rotation: 0,
        points: draftPath,
        strokeColor,
        strokeWidth,
        mode: activeTool === "highlight" ? "highlight" : "draw",
        textOnlyHighlight,
      },
    });
    setDraftPath(null);
  }

  const helperText =
    activeTool === "rect"
      ? "Rectangle selected: click the canvas to place it. Drag the corner handle to resize."
      : activeTool === "sticky"
        ? "Sticky selected: click the canvas to place it. Drag the corner handle to resize."
        : activeTool === "draw"
          ? "Draw selected: drag on the canvas to sketch. Ctrl+S saves the board snapshot."
          : activeTool === "highlight"
            ? "Highlight selected: drag on the canvas to mark an area. Ctrl+S saves the board snapshot."
            : activeTool === "erase"
              ? "Eraser selected: drag over strokes, shapes, or sticky notes to remove them."
            : activeTool === "delete"
              ? "Delete selected: click an existing shape, sticky, or stroke to remove it."
              : "Select tool: drag shapes to move them. Scroll horizontally or vertically for more whiteboard space.";

  const shouldShowStrokePanel = activeTool === "draw" || activeTool === "highlight";
  const shouldShowStickyPanel = activeTool === "sticky";

  return (
    <section className="flex min-h-[calc(100vh-82px)] flex-col border-t-2 border-ink-primary">
      <Toolbar
        activeTool={activeTool}
        onToolChange={setActiveTool}
        onSave={() => void saveBoard()}
        saveStatus={saveStatus}
      />
      {shouldShowStrokePanel && (
        <div className="flex flex-wrap items-center gap-5 border-b-2 border-ink-primary bg-bg-panel px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-ink-secondary">Colours</span>
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Use ${color}`}
                onClick={() => setStrokeColor(color)}
                className="h-8 w-8 border-2 border-ink-primary shadow-brutalSm"
                style={{
                  backgroundColor: color,
                  outline: strokeColor === color ? "2px solid #1B4DFF" : "none",
                  outlineOffset: "2px",
                }}
              />
            ))}
          </div>
          <label className="flex items-center gap-3 text-sm font-medium text-ink-secondary">
            Thickness
            <input
              type="range"
              min={2}
              max={28}
              value={strokeWidth}
              onChange={(event) => setStrokeWidth(Number(event.target.value))}
              className="w-40 accent-accent-primary"
            />
            <span className="w-8 text-ink-primary">{strokeWidth}</span>
          </label>
          {activeTool === "highlight" && (
            <label className="flex items-center gap-2 text-sm font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={textOnlyHighlight}
                onChange={(event) => setTextOnlyHighlight(event.target.checked)}
                className="h-5 w-5 accent-accent-primary"
              />
              Text only highlight
            </label>
          )}
        </div>
      )}
      {shouldShowStickyPanel && (
        <div className="flex flex-wrap items-center gap-3 border-b-2 border-ink-primary bg-bg-panel px-4 py-3">
          <span className="text-sm font-medium text-ink-secondary">Sticky color</span>
          {STICKY_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={`Use sticky color ${color}`}
              onClick={() => setStickyColor(color)}
              className="h-8 w-8 border-2 border-ink-primary shadow-brutalSm"
              style={{
                backgroundColor: color,
                outline: stickyColor === color ? "2px solid #1B4DFF" : "none",
                outlineOffset: "2px",
              }}
            />
          ))}
        </div>
      )}
      <div className="border-b-2 border-ink-primary bg-bg-inset px-4 py-2 text-sm font-medium text-ink-secondary">
        {helperText}
      </div>
      <div className="relative flex-1 overflow-auto bg-bg-canvas">
        <div
        className="canvas-grid relative"
        style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
          onClick={(event) => {
          if (
            event.target !== event.currentTarget ||
            activeTool === "draw" ||
            activeTool === "highlight" ||
            activeTool === "erase"
          ) {
            return;
          }
          addShape(pointFromEvent(event));
        }}
        onMouseDown={(event) => {
          if (event.target !== event.currentTarget) {
            return;
          }

          const point = pointFromEvent(event);
          if (activeTool === "draw" || activeTool === "highlight") {
            setDraftPath([point]);
            return;
          }

          if (activeTool === "erase") {
            erasedIdsRef.current.clear();
            eraseAt(point);
          }
        }}
        onMouseMove={(event) => {
          const point = pointFromEvent(event);
          sendCursor(point);

          if (activeTool === "erase" && event.buttons === 1) {
            eraseAt(point);
            return;
          }

          if (draftPath) {
            setDraftPath((current) => (current ? [...current, point] : current));
            return;
          }

          if (!dragState) {
            return;
          }

          if (dragState.kind === "move") {
            setLocalShapes((current) => ({
              ...current,
              [dragState.id]: {
                ...shapes[dragState.id],
                x: point.x - dragState.offsetX,
                y: point.y - dragState.offsetY,
              },
            }));
            return;
          }

          const width = Math.max(80, dragState.startWidth + point.x - dragState.startX);
          const height = Math.max(60, dragState.startHeight + point.y - dragState.startY);
          setLocalShapes((current) => ({
            ...current,
            [dragState.id]: {
              ...shapes[dragState.id],
              width,
              height,
            },
          }));
        }}
        onMouseUp={() => {
          if (draftPath) {
            finishPath();
            return;
          }

          if (activeTool === "erase") {
            erasedIdsRef.current.clear();
          }

          if (!dragState) {
            return;
          }

          const shape = localShapes[dragState.id] ?? shapes[dragState.id];
          sendOperation({ op_type: "move", payload: shape });
          setDragState(null);
          setLocalShapes({});
        }}
        onMouseLeave={() => {
          if (draftPath) {
            finishPath();
          }
          if (activeTool === "erase") {
            erasedIdsRef.current.clear();
          }
        }}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          {Object.values(shapes).filter((shape) => shape.type === "path").map((shape) => (
            <polyline
              key={shape.id}
              points={(shape.points ?? []).map((point) => `${point.x},${point.y}`).join(" ")}
              fill="none"
              stroke={shape.strokeColor ?? shape.color ?? "#0B1F1A"}
              strokeWidth={shape.strokeWidth ?? 6}
              strokeLinecap="square"
              strokeLinejoin="miter"
              opacity={shape.mode === "highlight" ? 0.72 : 1}
            />
          ))}
          {draftPath && (
            <polyline
              points={draftPath.map((point) => `${point.x},${point.y}`).join(" ")}
              fill="none"
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="square"
              strokeLinejoin="miter"
              opacity={activeTool === "highlight" ? 0.72 : 1}
            />
          )}
        </svg>

        {Object.values(shapes).filter((shape) => shape.type !== "path").map((shape) => (
          <div
            key={shape.id}
            className="absolute border-2 border-ink-primary bg-bg-panel p-3 shadow-brutalSm brutal-transition hover:shadow-brutalMd"
            style={{
              width: shape.width,
              height: shape.height,
              transform: `translate(${shape.x}px, ${shape.y}px) rotate(${shape.rotation}deg)`,
              backgroundColor: shape.color ?? "#FFFFFF",
            }}
            onMouseDown={(event) => {
              event.stopPropagation();
              if (activeTool === "delete") {
                sendOperation({ op_type: "delete", payload: { id: shape.id } });
                return;
              }

              const target = event.currentTarget.getBoundingClientRect();
              setDragState({
                kind: "move",
                id: shape.id,
                offsetX: event.clientX - target.left,
                offsetY: event.clientY - target.top,
              });
            }}
          >
            {shape.type === "sticky" ? (
              <div className="flex h-full flex-col">
                {shape.pinned && (
                  <span className="absolute right-3 top-2 text-xs font-bold text-ink-secondary">
                    PIN
                  </span>
                )}
                <textarea
                  value={shape.content ?? ""}
                  onMouseDown={(event) => event.stopPropagation()}
                  onChange={(event) => {
                    const updated = { ...shape, content: event.target.value };
                    setLocalShapes((current) => ({ ...current, [shape.id]: updated }));
                  }}
                  onBlur={() => {
                    const updated = localShapes[shape.id] ?? shape;
                    sendOperation({ op_type: "move", payload: updated });
                    setLocalShapes({});
                  }}
                  className="min-h-0 flex-1 resize-none border-0 bg-transparent text-base font-medium leading-tight text-ink-primary outline-none"
                />
                <div className="mt-2 flex items-center gap-2 text-xs font-medium">
                  <span
                    className="grid h-6 w-6 place-items-center border border-ink-primary text-[10px]"
                    style={{ backgroundColor: colorForUser(shape.author_id ?? "local") }}
                  >
                    {initialsForUser(shape.author_name ?? shape.author_id ?? "You")}
                  </span>
                  <span>{shape.author_name ?? "You"}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-ink-primary">Shape</p>
            )}
            <button
              type="button"
              aria-label="Resize"
              className="absolute bottom-1 right-1 h-5 w-5 cursor-nwse-resize border-2 border-ink-primary bg-accent-secondary shadow-[1px_1px_0_#0B1F1A]"
              onMouseDown={(event) => {
                event.stopPropagation();
                const point = {
                  x: shape.x + shape.width,
                  y: shape.y + shape.height,
                };
                setDragState({
                  kind: "resize",
                  id: shape.id,
                  startX: point.x,
                  startY: point.y,
                  startWidth: shape.width,
                  startHeight: shape.height,
                });
              }}
            />
          </div>
        ))}

        {Object.values(shapes).filter((shape) => shape.type === "path").map((shape) => {
          const firstPoint = shape.points?.[0];
          if (!firstPoint || activeTool !== "delete") {
            return null;
          }

          return (
            <button
              key={`hit-${shape.id}`}
              type="button"
              className="absolute h-5 w-5 border-2 border-ink-primary bg-accent-danger shadow-brutalSm"
              style={{ transform: `translate(${firstPoint.x - 8}px, ${firstPoint.y - 8}px)` }}
              onClick={() => sendOperation({ op_type: "delete", payload: { id: shape.id } })}
              aria-label="Delete stroke"
            />
          );
        })}

        {Object.values(collaborators).map((collaborator) => (
          <RemoteCursor key={collaborator.user_id} collaborator={collaborator} />
        ))}
        </div>
      </div>
    </section>
  );
}
