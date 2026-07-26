export type OperationType =
  | "insert"
  | "update"
  | "delete"
  | "move"
  | "cursor_move"
  | "presence";

export type DocumentType = "note" | "board";
export type DocumentKind = "document" | "note" | "whiteboard" | "asset" | "project";

export type OperationPayload = {
  id?: string;
  block_id?: string;
  shape_id?: string;
  content?: string;
  x?: number;
  y?: number;
  rotation?: number;
  order?: number;
  color?: string;
  pinned?: boolean;
  author_id?: string;
  author_name?: string;
  cursor?: CursorPosition;
  last_active?: string;
  [key: string]: unknown;
};

export type Operation = {
  doc_id: string;
  op_type: OperationType;
  payload: OperationPayload;
  user_id: string;
  seq?: number;
  timestamp?: string;
  client_id?: string;
  pending?: boolean;
};

export type NoteBlockData = {
  id: string;
  content: string;
  order: number;
  color?: string;
};

export type ShapeData = {
  id: string;
  type: "rect" | "sticky" | "path";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  content?: string;
  color?: string;
  pinned?: boolean;
  author_id?: string;
  author_name?: string;
  points?: CursorPosition[];
  strokeColor?: string;
  strokeWidth?: number;
  mode?: "draw" | "highlight";
  textOnlyHighlight?: boolean;
};

export type DocumentState = {
  blocks: Record<string, NoteBlockData>;
  shapes: Record<string, ShapeData>;
  lastSeq: number;
};

export type Snapshot = {
  last_seq: number;
  state: Record<string, unknown>;
} | null;

export type DocumentMeta = {
  id: string;
  title: string;
  type: DocumentType;
  doc_type: DocumentKind;
  created_by: string;
  updated_at: string;
  snapshot: Snapshot;
  last_seq: number;
  tags: string[];
  starred: boolean;
  progress: number | null;
  color: string | null;
  collaborators: string[];
};

export type CursorPosition = {
  x: number;
  y: number;
};

export type Collaborator = {
  user_id: string;
  cursor?: CursorPosition;
  last_active?: string;
  color: string;
};

export type ConnectionStatus =
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed";

export type SyncInitMessage = {
  type: "sync_init";
  doc_id: string;
  snapshot: Snapshot;
  operations?: Operation[];
  last_seq: number;
};

export type OperationMessage =
  | ({ type: "operation"; operation: Operation })
  | ({ type: "operation" } & Operation);

export type AckMessage = {
  type: "ack";
  op_type?: OperationType;
  seq: number;
  timestamp: string;
};

export type ServerMessage =
  | SyncInitMessage
  | OperationMessage
  | AckMessage
  | { type: "user_left"; user_id: string }
  | { type: "error"; message: string; details?: unknown };
