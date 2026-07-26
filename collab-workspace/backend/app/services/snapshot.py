from datetime import datetime
from app.db import get_db

async def collapse_snapshot(doc_id: str):
    """
    Collapses operations for a given doc_id into a single snapshot.
    It reads operations starting after the last collapsed sequence number,
    applies them sequentially using a dictionary update per block/shape ID,
    and saves the collapsed snapshot back to the document.
    """
    db = get_db()
    doc = await db.documents.find_one({"_id": doc_id})
    if not doc:
        return None

    # Get current snapshot, or initialize if empty
    snapshot = doc.get("snapshot")
    if not snapshot:
        snapshot = {"last_seq": 0, "data": {}}
    
    last_collapsed_seq = snapshot.get("last_seq", 0)
    
    # Query operations newer than the current snapshot's last collapsed sequence
    cursor = db.operations.find({
        "doc_id": doc_id,
        "seq": {"$gt": last_collapsed_seq}
    }).sort("seq", 1)
    
    operations = await cursor.to_list(length=None)
    if not operations:
        return snapshot  # No new operations to collapse

    data = snapshot.get("data", {})
    new_last_seq = last_collapsed_seq

    for op in operations:
        op_type = op.get("op_type")
        payload = op.get("payload") or {}
        seq = op.get("seq")
        
        if seq is not None:
            new_last_seq = max(new_last_seq, seq)
            
        # Ignore cursor moves and presence changes when collapsing document snapshots
        if op_type in ("presence", "cursor_move"):
            continue
            
        item_id = payload.get("id")
        if not item_id:
            continue
            
        if op_type in ("insert", "update", "move"):
            if item_id not in data:
                data[item_id] = {}
            # Merge payload keys (placeholder logic for state reduction)
            data[item_id].update(payload)
        elif op_type == "delete":
            data.pop(item_id, None)

    new_snapshot = {
        "last_seq": new_last_seq,
        "data": data
    }

    # Update document in MongoDB with the fresh snapshot
    await db.documents.update_one(
        {"_id": doc_id},
        {
            "$set": {
                "snapshot": new_snapshot,
                "updated_at": datetime.utcnow()
            }
        }
    )
    return new_snapshot
