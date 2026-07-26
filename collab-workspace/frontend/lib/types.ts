export type OpType = "insert" | "update" | "delete" | "move" | "cursor_move" | "presence";

export interface Operation {
  doc_id: string;
  op_type: OpType;
  payload: Record<string, any>;
  user_id: string;
  seq?: number;
  timestamp?: string;
  // Local-only tag to support optimistic updates mapping
  clientId?: string;
}

export interface DocumentState {
  last_seq: number;
  data: Record<string, any>; // Keyed by item/block/shape ID
}

export interface Collaborator {
  user_id: string;
  cursor_x?: number;
  cursor_y?: number;
  last_active: number;
  status: "joined" | "left" | "active";
  color: string; // Tailored color index or value
}
