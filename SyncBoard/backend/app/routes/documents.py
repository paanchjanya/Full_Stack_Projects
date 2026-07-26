from datetime import datetime
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, status

from app.db import db
from app.models.document import DocumentCreate, DocumentOut, DocumentUpdate
from app.services.snapshot import collapse_snapshot

router = APIRouter(prefix="/documents", tags=["documents"])


def _legacy_type_from_kind(doc_type: str | None) -> str:
    return "board" if doc_type == "whiteboard" else "note"


def _kind_from_legacy_type(document_type: str | None) -> str:
    return "whiteboard" if document_type == "board" else "note"


def _serialize_document(document: dict) -> DocumentOut:
    legacy_type = document.get("type") or _legacy_type_from_kind(document.get("doc_type"))
    doc_type = document.get("doc_type") or _kind_from_legacy_type(legacy_type)
    return DocumentOut(
        id=str(document["_id"]),
        title=document["title"],
        type=legacy_type,
        doc_type=doc_type,
        created_by=document["created_by"],
        updated_at=document["updated_at"],
        snapshot=document.get("snapshot"),
        last_seq=document.get("last_seq", 0),
        tags=document.get("tags", []),
        starred=document.get("starred", False),
        progress=document.get("progress"),
        color=document.get("color"),
        collaborators=document.get("collaborators", []),
    )


@router.post("", response_model=dict[str, str], status_code=status.HTTP_201_CREATED)
async def create_document(document: DocumentCreate) -> dict[str, str]:
    now = datetime.utcnow()
    doc_id = str(uuid4())
    doc_type = document.doc_type or _kind_from_legacy_type(document.type)
    collaborators = sorted(set([document.created_by, *document.collaborators]))
    result = await db.documents.insert_one(
        {
            "_id": doc_id,
            "title": document.title,
            "type": document.type,
            "doc_type": doc_type,
            "created_by": document.created_by,
            "updated_at": now,
            "snapshot": None,
            "last_seq": 0,
            "tags": document.tags,
            "starred": document.starred,
            "progress": document.progress,
            "color": document.color,
            "collaborators": collaborators,
        }
    )
    return {"doc_id": str(result.inserted_id)}


@router.get("/{doc_id}", response_model=DocumentOut)
async def get_document(doc_id: str) -> DocumentOut:
    document = await db.documents.find_one({"_id": doc_id})
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return _serialize_document(document)


@router.patch("/{doc_id}", response_model=DocumentOut)
async def update_document(doc_id: str, document_update: DocumentUpdate) -> DocumentOut:
    update_fields = {}
    if document_update.title is not None:
        title = document_update.title.strip()
        if not title:
            raise HTTPException(status_code=400, detail="Title cannot be empty")
        update_fields["title"] = title
    if document_update.doc_type is not None:
        update_fields["doc_type"] = document_update.doc_type
        update_fields["type"] = _legacy_type_from_kind(document_update.doc_type)
    if document_update.tags is not None:
        update_fields["tags"] = document_update.tags
    if document_update.starred is not None:
        update_fields["starred"] = document_update.starred
    if "progress" in document_update.model_fields_set:
        update_fields["progress"] = document_update.progress
    if "color" in document_update.model_fields_set:
        update_fields["color"] = document_update.color
    if document_update.collaborators is not None:
        update_fields["collaborators"] = document_update.collaborators

    if not update_fields:
        document = await db.documents.find_one({"_id": doc_id})
    else:
        update_fields["updated_at"] = datetime.utcnow()
        await db.documents.update_one({"_id": doc_id}, {"$set": update_fields})
        document = await db.documents.find_one({"_id": doc_id})

    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return _serialize_document(document)


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(doc_id: str) -> None:
    result = await db.documents.delete_one({"_id": doc_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Document not found")

    await db.operations.delete_many({"doc_id": doc_id})


@router.get("", response_model=list[DocumentOut])
async def list_documents(user_id: str = Query(...)) -> list[DocumentOut]:
    cursor = db.documents.find({"created_by": user_id}).sort("updated_at", -1)
    return [_serialize_document(document) async for document in cursor]


@router.post("/{doc_id}/collapse", response_model=dict)
async def collapse_document(doc_id: str) -> dict:
    try:
        return await collapse_snapshot(doc_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
