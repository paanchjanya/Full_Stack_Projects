from fastapi import WebSocket

class ConnectionManager:
    """
    Manages active WebSocket connections grouped by document/board rooms.
    This class enables real-time collaboration by mapping each document (doc_id)
    to a list of connected client WebSocket instances.
    
    Room-based Broadcast Flow:
    1. Connection: When a client connects to a specific doc_id, they are registered
       into the room corresponding to that doc_id (self.rooms[doc_id]).
    2. Broadcast: When a client sends a state change (operation or cursor position),
       that message is broadcasted to all other clients in the same room. The sender
       is excluded from receiving their own broadcast to prevent duplicate updates.
    3. Disconnection & Cleanup: When a client disconnects, they are removed from
       the room's connection list. If a room has no active connections left,
       the room key is fully removed from memory to prevent memory leaks.
    """
    def __init__(self):
        # Maps doc_id to a list of active WebSocket connections
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, doc_id: str, websocket: WebSocket):
        """
        Accepts the WebSocket connection and appends it to the specified document's room.
        """
        await websocket.accept()
        if doc_id not in self.rooms:
            self.rooms[doc_id] = []
        self.rooms[doc_id].append(websocket)

    def disconnect(self, doc_id: str, websocket: WebSocket):
        """
        Deregisters the WebSocket from the document room and handles memory cleanup.
        """
        if doc_id in self.rooms:
            if websocket in self.rooms[doc_id]:
                self.rooms[doc_id].remove(websocket)
            # If no clients are left in the room, clean up the room reference
            if not self.rooms[doc_id]:
                del self.rooms[doc_id]

    async def broadcast(self, doc_id: str, message: dict, sender: WebSocket):
        """
        Sends a message to all active WebSocket connections in a room EXCEPT the sender.
        Handles connection errors gracefully by cleaning up dead sockets.
        """
        if doc_id not in self.rooms:
            return
        
        dead_connections = []
        for connection in self.rooms[doc_id]:
            if connection != sender:
                try:
                    await connection.send_json(message)
                except Exception:
                    # Track dead connections to clean up after loop iteration
                    dead_connections.append(connection)
        
        for conn in dead_connections:
            self.disconnect(doc_id, conn)
