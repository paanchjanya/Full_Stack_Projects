import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException, Query
from app.db import get_db
from app.models.document import DocumentCreate
from app.services.snapshot import collapse_snapshot

router = APIRouter(prefix="/documents", tags=["documents"])

@router.post("")
async def create_document(doc_in: DocumentCreate):
    """
    Creates a new document or whiteboard session, returns the newly generated doc_id.
    """
    db = get_db()
    doc_id = uuid.uuid4().hex
    
    doc_data = {
        "_id": doc_id,
        "title": doc_in.title,
        "type": doc_in.type,
        "created_by": doc_in.created_by,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "snapshot": None,
        "last_seq": 0
    }
    
    await db.documents.insert_one(doc_data)
    return {"doc_id": doc_id}

@router.get("/{doc_id}")
async def get_document(doc_id: str):
    """
    Fetches the document's metadata and its latest collapsed snapshot state.
    Used for initial page rendering before starting a WebSocket sync.
    """
    db = get_db()
    doc = await db.documents.find_one({"_id": doc_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    return {
        "title": doc.get("title"),
        "type": doc.get("type"),
        "created_by": doc.get("created_by"),
        "snapshot": doc.get("snapshot"),
        "last_seq": doc.get("last_seq", 0),
        "updated_at": doc.get("updated_at")
    }

@router.get("")
async def list_documents(user_id: str = Query(..., description="Filter documents by user ID who created them")):
    """
    Lists all documents/boards associated with a given user.
    """
    db = get_db()
    cursor = db.documents.find({"created_by": user_id})
    docs = await cursor.to_list(length=100)
    
    result = []
    for doc in docs:
        result.append({
            "doc_id": doc.get("_id"),
            "title": doc.get("title"),
            "type": doc.get("type"),
            "created_by": doc.get("created_by"),
            "last_seq": doc.get("last_seq", 0),
            "updated_at": doc.get("updated_at")
        })
    return result

@router.patch("/{doc_id}")
async def update_document(doc_id: str, title: str = Query(..., description="The new document title")):
    """
    Updates document metadata like title.
    """
    db = get_db()
    result = await db.documents.update_one(
        {"_id": doc_id},
        {"$set": {"title": title, "updated_at": datetime.utcnow()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"status": "success"}

@router.post("/{doc_id}/collapse")
async def trigger_collapse(doc_id: str):
    """
    Exposes manual snapshot collapsing endpoint.
    Reduces history of operations into a single snapshot state.
    """
    new_snapshot = await collapse_snapshot(doc_id)
    if new_snapshot is None:
        raise HTTPException(status_code=404, detail="Document not found or collapse failed")
    return {"status": "success", "snapshot": new_snapshot}

@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    """
    Deletes a document and cleans up all its operations.
    """
    db = get_db()
    
    # Delete metadata record
    result = await db.documents.delete_one({"_id": doc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Delete associated ops history
    await db.operations.delete_many({"doc_id": doc_id})
    
    return {"status": "success"}
