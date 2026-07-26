import type { DocumentState, Operation, ShapeData } from "@/lib/types";

export const emptyDocumentState: DocumentState = {
  blocks: {},
  shapes: {},
  lastSeq: 0,
};

function objectId(payload: Operation["payload"]): string | undefined {
  return (
    payload.id?.toString() ??
    payload.block_id?.toString() ??
    payload.shape_id?.toString()
  );
}

export function stateFromSnapshot(snapshotState: Record<string, unknown> | null | undefined): DocumentState {
  if (!snapshotState) {
    return emptyDocumentState;
  }

  const blocks: DocumentState["blocks"] = {};
  const shapes: DocumentState["shapes"] = {};

  for (const [id, value] of Object.entries(snapshotState)) {
    if (!value || typeof value !== "object") {
      continue;
    }

    const item = value as Record<string, unknown>;
    if (item.type === "rect" || item.type === "sticky" || item.type === "path" || "x" in item || "y" in item) {
      shapes[id] = {
        id,
        type: item.type === "sticky" ? "sticky" : item.type === "path" ? "path" : "rect",
        x: Number(item.x ?? 80),
        y: Number(item.y ?? 80),
        width: Number(item.width ?? 180),
        height: Number(item.height ?? 110),
        rotation: Number(item.rotation ?? 0),
        content: String(item.content ?? ""),
        color: String(item.color ?? "#FFFFFF"),
        points: Array.isArray(item.points) ? item.points as ShapeData["points"] : undefined,
        strokeColor: String(item.strokeColor ?? item.color ?? "#0B1F1A"),
        strokeWidth: Number(item.strokeWidth ?? 6),
        mode: item.mode === "highlight" ? "highlight" : item.mode === "draw" ? "draw" : undefined,
        textOnlyHighlight: Boolean(item.textOnlyHighlight ?? false),
        pinned: Boolean(item.pinned ?? false),
        author_id: typeof item.author_id === "string" ? item.author_id : undefined,
        author_name: typeof item.author_name === "string" ? item.author_name : undefined,
      };
    } else {
      blocks[id] = {
        id,
        content: String(item.content ?? ""),
        order: Number(item.order ?? Object.keys(blocks).length),
        color: String(item.color ?? "#0E7C66"),
      };
    }
  }

  return { blocks, shapes, lastSeq: 0 };
}

export function docReducer(state: DocumentState, operation: Operation): DocumentState {
  const seq = operation.seq ?? state.lastSeq;

  if (operation.op_type === "cursor_move" || operation.op_type === "presence") {
    return { ...state, lastSeq: Math.max(state.lastSeq, seq) };
  }

  const id = objectId(operation.payload);
  if (!id) {
    return { ...state, lastSeq: Math.max(state.lastSeq, seq) };
  }

  if (operation.op_type === "delete") {
    const { [id]: _deletedBlock, ...blocks } = state.blocks;
    const { [id]: _deletedShape, ...shapes } = state.shapes;
    return { blocks, shapes, lastSeq: Math.max(state.lastSeq, seq) };
  }

  if (operation.op_type === "move") {
    const current: ShapeData = state.shapes[id] ?? {
      id,
      type: "rect",
      x: 80,
      y: 80,
      width: 180,
      height: 110,
      rotation: 0,
      content: "",
      color: "#FFFFFF",
    };

    const nextType =
      operation.payload.type === "sticky" || operation.payload.type === "path"
        ? operation.payload.type
        : operation.payload.type === "rect"
          ? "rect"
          : current.type;

    return {
      ...state,
      shapes: {
        ...state.shapes,
        [id]: {
          ...current,
          ...operation.payload,
          id,
          type: nextType,
          x: Number(operation.payload.x ?? current.x),
          y: Number(operation.payload.y ?? current.y),
          width: Number(operation.payload.width ?? current.width),
          height: Number(operation.payload.height ?? current.height),
          rotation: Number(operation.payload.rotation ?? current.rotation),
        },
      },
      lastSeq: Math.max(state.lastSeq, seq),
    };
  }

  const current = state.blocks[id] ?? {
    id,
    content: "",
    order: Object.keys(state.blocks).length,
    color: "#0E7C66",
  };

  return {
    ...state,
    blocks: {
      ...state.blocks,
      [id]: {
        ...current,
        ...operation.payload,
        id,
        content: String(operation.payload.content ?? current.content),
        order: Number(operation.payload.order ?? current.order),
        color: String(operation.payload.color ?? current.color),
      },
    },
    lastSeq: Math.max(state.lastSeq, seq),
  };
}
