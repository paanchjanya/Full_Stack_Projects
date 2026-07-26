import { DocumentState, Operation } from "../types";

export function docReducer(state: DocumentState, op: Operation): DocumentState {
  const { op_type, payload, seq } = op;
  const newLastSeq = seq !== undefined && seq !== null ? Math.max(state.last_seq, seq) : state.last_seq;

  // Make a shallow copy of the state data
  const newData = { ...state.data };

  switch (op_type) {
    case "insert":
    case "update":
    case "move": {
      const itemId = payload.id;
      if (!itemId) return state;
      
      // Update block/shape state
      newData[itemId] = {
        ...newData[itemId],
        ...payload,
      };
      
      return {
        last_seq: newLastSeq,
        data: newData,
      };
    }
    case "delete": {
      const itemId = payload.id;
      if (!itemId) return state;
      
      delete newData[itemId];
      
      return {
        last_seq: newLastSeq,
        data: newData,
      };
    }
    case "cursor_move":
    case "presence":
      // Transient collaboration events are handled outside document content state
      // (in the collaborators map) to avoid triggering full document updates.
      return {
        ...state,
        last_seq: newLastSeq,
      };
    default:
      return state;
  }
}
