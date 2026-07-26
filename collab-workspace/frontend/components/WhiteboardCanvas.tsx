import React, { useState, useRef, useEffect } from "react";
import { ToolType } from "./Toolbar";
import { RemoteCursor } from "./RemoteCursor";
import { Collaborator } from "../lib/types";

interface Shape {
  id: string;
  type: "rectangle" | "circle" | "text" | "arrow" | "sticky";
  x: number;
  y: number;
  width: number;
  height: number;
  text?: string;
  color?: string;
}

const STICKY_COLORS = [
  "#FFF3BF", // Pastel Yellow
  "#D3F9D8", // Pastel Green
  "#D0EBFF", // Pastel Blue
  "#FFDEEB", // Pastel Pink
  "#FFE8CC", // Pastel Orange
];

interface WhiteboardCanvasProps {
  shapes: Record<string, Shape>;
  activeTool: ToolType;
  collaborators: Record<string, Collaborator>;
  onSendOp: (op: any) => void;
  onCursorMove: (x: number, y: number) => void;
}

export const WhiteboardCanvas: React.FC<WhiteboardCanvasProps> = ({
  shapes,
  activeTool,
  collaborators,
  onSendOp,
  onCursorMove,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Pan states
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  
  // Dragging shape states
  const [draggedShapeId, setDraggedShapeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [tempDraggedPos, setTempDraggedPos] = useState<{ x: number; y: number } | null>(null);
  
  // Drawing shape states
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState({ x: 0, y: 0 });
  const [tempShape, setTempShape] = useState<Shape | null>(null);
  
  // Inline text editing states
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingTextValue, setEditingTextValue] = useState("");

  // Cursor broadcast throttling
  const lastCursorSentRef = useRef(0);

  // Wheel listener for infinite canvas panning
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Prevent default page scrolling when navigating inside container
      e.preventDefault();
      setPanX((prev) => prev - e.deltaX);
      setPanY((prev) => prev - e.deltaY);
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Get mouse coordinates relative to the pannable canvas
    const x = e.clientX - rect.left - panX;
    const y = e.clientY - rect.top - panY;

    // Check if clicking on an existing shape (search from top/latest first)
    const clickedShape = Object.values(shapes)
      .reverse()
      .find((shape) => {
        return (
          x >= shape.x &&
          x <= shape.x + shape.width &&
          y >= shape.y &&
          y <= shape.y + shape.height
        );
      });

    // 1. Eraser Tool: Click on shape to erase it instantly
    if (activeTool === "eraser") {
      if (clickedShape) {
        onSendOp({
          op_type: "delete",
          payload: { id: clickedShape.id },
        });
      }
      return;
    }

    if (activeTool === "select") {
      if (clickedShape) {
        // If clicking on text/sticky block that is currently being edited, do not trigger drag
        if (editingTextId === clickedShape.id) {
          return;
        }
        setDraggedShapeId(clickedShape.id);
        setDragOffset({ x: x - clickedShape.x, y: y - clickedShape.y });
        setTempDraggedPos({ x: clickedShape.x, y: clickedShape.y });
      } else {
        // Clicked empty space: start panning
        setIsPanning(true);
        // Clear editing state when clicking empty space
        if (editingTextId) {
          setEditingTextId(null);
        }
      }
    } else {
      // Drawing a new shape
      setIsDrawing(true);
      setDrawStart({ x, y });
      
      const newShapeId = `shape_${Math.random().toString(36).substring(2, 9)}`;
      
      // Determine colors for sticky notes (cycled) or defaults
      const color =
        activeTool === "sticky"
          ? STICKY_COLORS[Object.keys(shapes).length % STICKY_COLORS.length]
          : "#0E7C66";

      setTempShape({
        id: newShapeId,
        type: activeTool as any,
        x,
        y,
        width: 10,
        height: 10,
        text:
          activeTool === "text"
            ? "Double click to edit"
            : activeTool === "sticky"
            ? "Double click to write description"
            : undefined,
        color,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Position relative to the pannable canvas
    const canvasX = e.clientX - rect.left - panX;
    const canvasY = e.clientY - rect.top - panY;

    // Send cursor move operation to collaborators (throttled)
    const now = Date.now();
    if (now - lastCursorSentRef.current > 50) {
      onCursorMove(canvasX, canvasY);
      lastCursorSentRef.current = now;
    }

    if (isPanning) {
      setPanX((prev) => prev + e.movementX);
      setPanY((prev) => prev + e.movementY);
    } else if (draggedShapeId && tempDraggedPos) {
      // Update dragged shape coordinates locally
      setTempDraggedPos({
        x: canvasX - dragOffset.x,
        y: canvasY - dragOffset.y,
      });
    } else if (isDrawing && tempShape) {
      const width = Math.abs(canvasX - drawStart.x);
      const height = Math.abs(canvasY - drawStart.y);
      const x = Math.min(canvasX, drawStart.x);
      const y = Math.min(canvasY, drawStart.y);

      setTempShape((prev) =>
        prev
          ? {
              ...prev,
              x,
              y,
              width: Math.max(10, width),
              height: Math.max(10, height),
            }
          : null
      );
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    } else if (draggedShapeId && tempDraggedPos) {
      // Drag end: send move operation
      onSendOp({
        op_type: "move",
        payload: {
          id: draggedShapeId,
          x: Math.round(tempDraggedPos.x),
          y: Math.round(tempDraggedPos.y),
        },
      });
      setDraggedShapeId(null);
      setTempDraggedPos(null);
    } else if (isDrawing && tempShape) {
      // Draw end: insert the new shape
      onSendOp({
        op_type: "insert",
        payload: tempShape,
      });
      setIsDrawing(false);
      setTempShape(null);
    }
  };

  const handleFinishTextEdit = (shapeId: string) => {
    onSendOp({
      op_type: "update",
      payload: {
        id: shapeId,
        text: editingTextValue,
      },
    });
    setEditingTextId(null);
  };

  // Merge the dragged shape position into shapes list for local render
  const renderShapes = { ...shapes };
  if (draggedShapeId && tempDraggedPos && renderShapes[draggedShapeId]) {
    renderShapes[draggedShapeId] = {
      ...renderShapes[draggedShapeId],
      x: tempDraggedPos.x,
      y: tempDraggedPos.y,
    };
  }

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`relative w-full h-full overflow-hidden border-2 border-ink-primary select-none ${
        activeTool === "select"
          ? (isPanning ? "cursor-grabbing" : "cursor-grab")
          : activeTool === "eraser"
          ? "cursor-cell"
          : "cursor-crosshair"
      }`}
      style={{ backgroundColor: "#EAF3EF" }}
    >
      {/* Subtle Hairline Grid Texture - Infinite Scrollable */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(var(--color-ink-secondary) 1.5px, transparent 1.5px)",
          backgroundSize: "28px 28px",
          backgroundPosition: `${panX}px ${panY}px`,
          opacity: 0.15,
        }}
      />

      {/* Pannable Canvas Area */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transform: `translate(${panX}px, ${panY}px)`,
        }}
      >
        {/* Render Saved Shapes */}
        {Object.values(renderShapes).map((shape) => {
          const borderClass = "border-2 border-ink-primary bg-bg-panel shadow-[2px_2px_0px_0px_var(--color-ink-primary)]";
          
          if (shape.type === "rectangle") {
            return (
              <div
                key={shape.id}
                style={{
                  position: "absolute",
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.width}px`,
                  height: `${shape.height}px`,
                }}
                className={`${borderClass} pointer-events-auto`}
              />
            );
          }

          if (shape.type === "circle") {
            return (
              <div
                key={shape.id}
                style={{
                  position: "absolute",
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.width}px`,
                  height: `${shape.height}px`,
                  borderRadius: "50%",
                }}
                className={`${borderClass} pointer-events-auto !rounded-full`}
              />
            );
          }

          if (shape.type === "text") {
            const isEditing = editingTextId === shape.id;

            return (
              <div
                key={shape.id}
                style={{
                  position: "absolute",
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.width}px`,
                  minHeight: `${shape.height}px`,
                }}
                className={`${borderClass} p-2 font-display text-sm font-bold text-ink-primary overflow-hidden pointer-events-auto select-text cursor-text`}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingTextId(shape.id);
                  setEditingTextValue(shape.text || "");
                }}
              >
                {isEditing ? (
                  <textarea
                    value={editingTextValue}
                    onChange={(e) => setEditingTextValue(e.target.value)}
                    onBlur={() => handleFinishTextEdit(shape.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleFinishTextEdit(shape.id);
                      }
                    }}
                    className="w-full h-full min-h-[60px] bg-transparent text-ink-primary font-display text-sm font-bold outline-none resize-none border-b border-accent-primary"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                ) : (
                  shape.text || "Double click to edit"
                )}
              </div>
            );
          }

          if (shape.type === "sticky") {
            const isEditing = editingTextId === shape.id;

            return (
              <div
                key={shape.id}
                style={{
                  position: "absolute",
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.width}px`,
                  height: `${shape.height}px`,
                  backgroundColor: shape.color || "#FFF3BF",
                }}
                className="border-2 border-ink-primary p-3 font-sans text-xs font-bold text-ink-primary overflow-hidden pointer-events-auto shadow-[3px_3px_0px_rgba(11,31,26,1)] hover:shadow-[4px_4px_0px_rgba(11,31,26,1)] hover:-translate-y-0.5 transition-all duration-200 select-text cursor-text flex items-center justify-center text-center leading-relaxed"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditingTextId(shape.id);
                  setEditingTextValue(shape.text || "");
                }}
              >
                {isEditing ? (
                  <textarea
                    value={editingTextValue}
                    onChange={(e) => setEditingTextValue(e.target.value)}
                    onBlur={() => handleFinishTextEdit(shape.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleFinishTextEdit(shape.id);
                      }
                    }}
                    className="w-full h-full bg-transparent text-ink-primary font-sans text-xs font-bold outline-none resize-none border-b border-ink-primary text-center"
                    autoFocus
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  />
                ) : (
                  shape.text || "Double click to write description"
                )}
              </div>
            );
          }

          if (shape.type === "arrow") {
            return (
              <div
                key={shape.id}
                style={{
                  position: "absolute",
                  left: `${shape.x}px`,
                  top: `${shape.y}px`,
                  width: `${shape.width}px`,
                  height: `${shape.height}px`,
                }}
                className="flex items-center justify-center pointer-events-auto"
              >
                <svg width="100%" height="100%" viewBox={`0 0 ${shape.width} ${shape.height}`}>
                  <defs>
                    <marker
                      id={`arrowhead-${shape.id}`}
                      markerWidth="10"
                      markerHeight="7"
                      refX="10"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 10 3.5, 0 7" fill="var(--color-ink-primary)" />
                    </marker>
                  </defs>
                  <line
                    x1="0"
                    y1="0"
                    x2={shape.width}
                    y2={shape.height}
                    stroke="var(--color-ink-primary)"
                    strokeWidth="3"
                    markerEnd={`url(#arrowhead-${shape.id})`}
                  />
                </svg>
              </div>
            );
          }

          return null;
        })}

        {/* Render Temp Drawing Shape */}
        {tempShape && (
          <div
            style={{
              position: "absolute",
              left: `${tempShape.x}px`,
              top: `${tempShape.y}px`,
              width: `${tempShape.width}px`,
              height: `${tempShape.height}px`,
              border: "2px dashed var(--color-accent-primary)",
              borderRadius: tempShape.type === "circle" ? "50%" : "0px",
              backgroundColor: tempShape.type === "sticky" ? tempShape.color : "transparent",
              opacity: tempShape.type === "sticky" ? 0.5 : 1,
            }}
            className={tempShape.type === "circle" ? "!rounded-full" : ""}
          />
        )}

        {/* Render Remote Cursors (synchronized to shapes canvas space) */}
        {Object.values(collaborators)
          .filter((c) => c.status !== "left" && c.cursor_x !== undefined && c.cursor_y !== undefined)
          .map((collab) => (
            <RemoteCursor
              key={collab.user_id}
              userId={collab.user_id}
              x={collab.cursor_x!}
              y={collab.cursor_y!}
              color={collab.color}
            />
          ))}
      </div>

      {/* Canvas Controls Overlay (Bottom Right) */}
      <div className="absolute bottom-4 right-4 z-10 flex gap-2 border-2 border-ink-primary bg-bg-panel p-2 shadow-[2px_2px_0px_var(--color-ink-primary)] font-mono text-xs">
        <span>PAN: DRAG BACKGROUND / SCROLL WHEEL</span>
        <span>|</span>
        <span>COORD: {Math.round(panX)}, {Math.round(panY)}</span>
      </div>
    </div>
  );
};
