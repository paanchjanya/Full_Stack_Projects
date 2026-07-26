from datetime import datetime
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import ValidationError
from pymongo import ReturnDocument

from app.db import db
from app.models.operation import Operation
from app.services.snapshot import collapse_snapshot
from app.ws.manager import manager

router = APIRouter(tags=["websocket"])


def _operation_message(operation: Operation) -> dict[str, Any]:
    return {
        "type": "operation",
        "operation": operation.model_dump(mode="json"),
    }


async def _load_pending_operations(doc_id: str, snapshot_last_seq: int) -> list[dict]:
    cursor = (
        db.operations.find({"doc_id": doc_id, "seq": {"$gt": snapshot_last_seq}})
        .sort("seq", 1)
    )
    operations: list[dict] = []
    async for operation in cursor:
        operation["id"] = str(operation.pop("_id"))
        operations.append(operation)
    return operations


@router.websocket("/ws/{doc_id}")
async def websocket_document_sync(
    websocket: WebSocket,
    doc_id: str,
    user_id: str,
) -> None:
    """Synchronize one document room over WebSocket.

    The path parameter `doc_id` selects the room. On connect, the server accepts
    the socket, registers it in `ConnectionManager`, sends the latest collapsed
    snapshot plus operations after that snapshot, and then listens for incoming
    operations. Each valid operation receives the next per-document sequence
    number via MongoDB `$inc`, is inserted into the operations log, and is
    broadcast to every other socket in the same doc_id room. When the socket
    closes, it is removed from the room and a small presence event is sent to
    remaining collaborators.
    """
    await manager.connect(doc_id, websocket)

    try:
        document = await db.documents.find_one({"_id": doc_id})
        if document is None:
            await websocket.send_json(
                {"type": "error", "message": "Document not found"}
            )
            return

        snapshot = document.get("snapshot")
        snapshot_last_seq = int((snapshot or {}).get("last_seq", 0))
        pending_operations = await _load_pending_operations(doc_id, snapshot_last_seq)

        await websocket.send_json(
            {
                "type": "sync_init",
                "doc_id": doc_id,
                "snapshot": snapshot,
                "operations": pending_operations,
                "last_seq": document.get("last_seq", 0),
            }
        )

        while True:
            raw_message = await websocket.receive_json()

            try:
                incoming = Operation.model_validate(
                    {
                        **raw_message,
                        "doc_id": doc_id,
                        "user_id": raw_message.get("user_id", user_id),
                    }
                )
            except ValidationError as exc:
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": "Malformed operation",
                        "details": exc.errors(),
                    }
                )
                continue

            updated_document = await db.documents.find_one_and_update(
                {"_id": doc_id},
                {
                    "$inc": {"last_seq": 1},
                    "$set": {"updated_at": datetime.utcnow()},
                },
                return_document=ReturnDocument.AFTER,
            )

            if updated_document is None:
                await websocket.send_json(
                    {"type": "error", "message": "Document not found"}
                )
                continue

            operation = incoming.model_copy(
                update={
                    "doc_id": doc_id,
                    "user_id": user_id,
                    "seq": updated_document["last_seq"],
                    "timestamp": datetime.utcnow(),
                }
            )

            await db.operations.insert_one(operation.model_dump())
            await manager.broadcast(doc_id, _operation_message(operation), websocket)
            await websocket.send_json(
                {
                    "type": "ack",
                    "op_type": operation.op_type,
                    "seq": operation.seq,
                    "timestamp": operation.timestamp.isoformat(),
                }
            )

            if operation.seq % 50 == 0:
                await collapse_snapshot(doc_id)

    except WebSocketDisconnect:
        pass
    finally:
        manager.disconnect(doc_id, websocket)
        await manager.broadcast(
            doc_id,
            {
                "type": "user_left",
                "doc_id": doc_id,
                "user_id": user_id,
                "timestamp": datetime.utcnow().isoformat(),
            },
            websocket,
        )
