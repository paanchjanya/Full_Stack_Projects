import asyncio
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from pydantic import ValidationError
from pymongo import ReturnDocument

from app.db import get_db
from app.ws.manager import ConnectionManager
from app.models.operation import Operation
from app.services.snapshot import collapse_snapshot

router = APIRouter()
manager = ConnectionManager()

@router.websocket("/ws/{doc_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    doc_id: str,
    user_id: str = Query(...)
):
    """
    WebSocket endpoint for real-time document synchronization.
    
    Flow of operations:
    1. Connection Acceptance: The connection is accepted and registered with the room's ConnectionManager.
    2. Initialization (sync_init): 
       - Fetches the document's latest snapshot.
       - Retrieves any operations with seq > snapshot.last_seq.
       - Combines them on-the-fly to get the absolute latest state.
       - Sends this state to the newly connected client as a "sync_init" message.
    3. Active Loop (On Receive):
       - Listens for incoming operations from the client.
       - Parses and validates the payload against the Pydantic Operation schema. Reject malformed inputs.
       - Atomically increments and assigns a monotonically increasing sequence number (seq) to the operation.
       - Stores the operation in the MongoDB "operations" collection.
       - Broadcasts the operation to all other connected clients in the room.
       - In background, check if the sequence number is a multiple of 50 to run snapshot collapsing.
    4. Disconnection:
       - Cleans up connection from the manager.
       - Broadcasts a "presence" leave message to notify other collaborators.
    """
    db = get_db()
    
    # 1. Accept and register connection
    await manager.connect(doc_id, websocket)
    
    try:
        # Check if the document exists
        doc = await db.documents.find_one({"_id": doc_id})
        if not doc:
            # Create document on the fly if not exists
            doc_data = {
                "_id": doc_id,
                "title": "Untitled Document",
                "type": "note",
                "created_by": user_id,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "snapshot": None,
                "last_seq": 0
            }
            await db.documents.insert_one(doc_data)
            doc = doc_data

        # 2. Fetch snapshot and newer operations to send initial state
        snapshot = doc.get("snapshot") or {"last_seq": 0, "data": {}}
        last_collapsed_seq = snapshot.get("last_seq", 0)
        
        cursor = db.operations.find({
            "doc_id": doc_id,
            "seq": {"$gt": last_collapsed_seq}
        }).sort("seq", 1)
        
        ops = await cursor.to_list(length=None)
        
        # Merge newer operations on-the-fly for sync_init payload
        current_data = dict(snapshot.get("data", {}))
        current_last_seq = last_collapsed_seq
        
        for op in ops:
            op_type = op.get("op_type")
            payload = op.get("payload") or {}
            seq = op.get("seq")
            
            if seq is not None:
                current_last_seq = max(current_last_seq, seq)
                
            if op_type in ("presence", "cursor_move"):
                continue
                
            item_id = payload.get("id")
            if not item_id:
                continue
                
            if op_type in ("insert", "update", "move"):
                if item_id not in current_data:
                    current_data[item_id] = {}
                current_data[item_id].update(payload)
            elif op_type == "delete":
                current_data.pop(item_id, None)

        up_to_date_snapshot = {
            "last_seq": current_last_seq,
            "data": current_data
        }
        
        # Send initial state
        init_message = {
            "type": "sync_init",
            "snapshot": up_to_date_snapshot,
            "last_seq": doc.get("last_seq", 0)
        }
        await websocket.send_json(init_message)

        # Notify other clients of new user presence
        presence_join = {
            "type": "operation",
            "op_type": "presence",
            "user_id": user_id,
            "doc_id": doc_id,
            "payload": {"status": "joined"},
            "timestamp": datetime.utcnow().isoformat(),
            "seq": -1
        }
        await manager.broadcast(doc_id, presence_join, websocket)

        # 3. Active operation receipt loop
        while True:
            data = await websocket.receive_json()
            
            try:
                # Validate operations against Pydantic schema
                # Client doesn't need to specify seq and timestamp
                op = Operation(**data)
            except ValidationError as e:
                # Send validation error back to sender
                await websocket.send_json({
                    "type": "error",
                    "detail": "Invalid operation payload structure",
                    "errors": e.errors()
                })
                continue
            
            # If transient operation (cursor_move or presence), bypass database and sequence numbers
            if op.op_type in ("cursor_move", "presence"):
                broadcast_msg = {
                    "type": "operation",
                    "op_type": op.op_type,
                    "payload": op.payload,
                    "user_id": op.user_id,
                    "seq": -1,
                    "timestamp": datetime.utcnow().isoformat(),
                    "doc_id": doc_id
                }
                await manager.broadcast(doc_id, broadcast_msg, websocket)
                continue
            
            # Timestamp assignment
            timestamp = datetime.utcnow()
            
            # Atomic sequence assignment using find_one_and_update
            updated_doc = await db.documents.find_one_and_update(
                {"_id": doc_id},
                {
                    "$inc": {"last_seq": 1},
                    "$set": {"updated_at": timestamp}
                },
                return_document=ReturnDocument.AFTER
            )
            
            if not updated_doc:
                # Fallback if document disappeared
                await websocket.send_json({
                    "type": "error",
                    "detail": "Document not found"
                })
                continue
                
            next_seq = updated_doc["last_seq"]
            
            # Persist operation in db
            op_dict = op.dict()
            op_dict["seq"] = next_seq
            op_dict["timestamp"] = timestamp
            
            await db.operations.insert_one(op_dict)
            
            # Send serialized broadcast message
            broadcast_msg = {
                "type": "operation",
                "op_type": op.op_type,
                "payload": op.payload,
                "user_id": op.user_id,
                "seq": next_seq,
                "timestamp": timestamp.isoformat(),
                "doc_id": doc_id
            }
            await manager.broadcast(doc_id, broadcast_msg, websocket)
            # Echo back to sender to allow sequence number reconciliation and clear pending flag
            await websocket.send_json(broadcast_msg)
            
            # 4. Trigger snapshot collapsing every 50 operations in background
            if next_seq % 50 == 0:
                asyncio.create_task(collapse_snapshot(doc_id))

    except WebSocketDisconnect:
        # Handle disconnect clean up
        manager.disconnect(doc_id, websocket)
        
        # Broadcast user left event
        presence_leave = {
            "type": "operation",
            "op_type": "presence",
            "user_id": user_id,
            "doc_id": doc_id,
            "payload": {"status": "left"},
            "timestamp": datetime.utcnow().isoformat(),
            "seq": -1
        }
        await manager.broadcast(doc_id, presence_leave, websocket)
    except Exception as e:
        manager.disconnect(doc_id, websocket)
