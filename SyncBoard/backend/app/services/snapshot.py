from datetime import datetime
from typing import Any

from app.db import db


def _apply_operation(state: dict[str, Any], operation: dict[str, Any]) -> None:
    """Deliberately simple placeholder merge for future note/board semantics."""
    op_type = operation["op_type"]
    payload = operation.get("payload") or {}
    item_id = payload.get("id") or payload.get("block_id") or payload.get("shape_id")

    if item_id is None:
        state.update(payload)
        return

    item_key = str(item_id)
    if op_type == "delete":
        state.pop(item_key, None)
        return

    current = state.get(item_key, {})
    if isinstance(current, dict):
        current.update(payload)
        state[item_key] = current
    else:
        state[item_key] = payload


async def collapse_snapshot(doc_id: str) -> dict[str, Any]:
    """Collapse stored operations into a generic latest-state snapshot.

    The merge strategy intentionally treats payloads as flexible dictionaries.
    If a payload contains `id`, `block_id`, or `shape_id`, that value becomes
    the state key and the payload is merged into that object. Delete operations
    remove the keyed object. Payloads without an object id are merged at the
    snapshot root. This keeps the service useful now while leaving exact
    operational semantics open for notes and whiteboards later.
    """
    document = await db.documents.find_one({"_id": doc_id})
    if document is None:
        raise ValueError(f"Document not found: {doc_id}")

    snapshot = document.get("snapshot") or {"last_seq": 0, "state": {}}
    last_collapsed_seq = int(snapshot.get("last_seq", 0))
    state = dict(snapshot.get("state") or {})

    cursor = (
        db.operations.find({"doc_id": doc_id, "seq": {"$gt": last_collapsed_seq}})
        .sort("seq", 1)
    )

    new_last_seq = last_collapsed_seq
    async for operation in cursor:
        _apply_operation(state, operation)
        new_last_seq = max(new_last_seq, int(operation["seq"]))

    new_snapshot = {"last_seq": new_last_seq, "state": state}
    await db.documents.update_one(
        {"_id": doc_id},
        {
            "$set": {
                "snapshot": new_snapshot,
                "updated_at": datetime.utcnow(),
            }
        },
    )
    return new_snapshot
