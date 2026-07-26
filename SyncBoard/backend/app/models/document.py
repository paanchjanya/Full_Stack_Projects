from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

DocumentType = Literal["note", "board"]
DocumentKind = Literal["document", "note", "whiteboard", "asset", "project"]


class DocumentCreate(BaseModel):
    title: str
    type: DocumentType
    created_by: str
    doc_type: DocumentKind | None = None
    tags: list[str] = Field(default_factory=list)
    starred: bool = False
    progress: int | None = Field(default=None, ge=0, le=100)
    color: str | None = None
    collaborators: list[str] = Field(default_factory=list)


class DocumentUpdate(BaseModel):
    title: str | None = None
    doc_type: DocumentKind | None = None
    tags: list[str] | None = None
    starred: bool | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    color: str | None = None
    collaborators: list[str] | None = None


class DocumentOut(BaseModel):
    id: str
    title: str
    type: DocumentType
    doc_type: DocumentKind
    created_by: str
    updated_at: datetime
    snapshot: dict[str, Any] | None = None
    last_seq: int = 0
    tags: list[str] = Field(default_factory=list)
    starred: bool = False
    progress: int | None = None
    color: str | None = None
    collaborators: list[str] = Field(default_factory=list)


class Snapshot(BaseModel):
    last_seq: int = 0
    state: dict[str, Any] = Field(default_factory=dict)
