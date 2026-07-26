from fastapi import WebSocket


class ConnectionManager:
    """Track WebSocket clients by document room and fan out room updates.

    Each note or whiteboard document is treated as a room, keyed by doc_id.
    When a client opens `/ws/{doc_id}`, it is added to that room's connection
    list. Incoming operations are stored by the WebSocket route, then broadcast
    through this manager to every other WebSocket in the same room. The sender
    is excluded because it already has its local optimistic operation and the
    server response can stay focused on validation or errors.
    """

    def __init__(self) -> None:
        self.rooms: dict[str, list[WebSocket]] = {}

    async def connect(self, doc_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self.rooms.setdefault(doc_id, []).append(websocket)

    def disconnect(self, doc_id: str, websocket: WebSocket) -> None:
        connections = self.rooms.get(doc_id)
        if not connections:
            return

        if websocket in connections:
            connections.remove(websocket)

        if not connections:
            self.rooms.pop(doc_id, None)

    async def broadcast(
        self,
        doc_id: str,
        message: dict,
        sender: WebSocket,
    ) -> None:
        connections = list(self.rooms.get(doc_id, []))
        disconnected: list[WebSocket] = []

        for connection in connections:
            if connection is sender:
                continue

            try:
                await connection.send_json(message)
            except RuntimeError:
                disconnected.append(connection)

        for connection in disconnected:
            self.disconnect(doc_id, connection)


manager = ConnectionManager()
