from datetime import datetime
from typing import Literal, Optional, Dict, Any
from pydantic import BaseModel, Field

class DocumentCreate(BaseModel):
    title: str
    type: Literal["note", "board"]
    created_by: str

class Document(BaseModel):
    id: str = Field(..., alias="_id")
    title: str
    type: Literal["note", "board"]
    created_by: str
    updated_at: datetime
    snapshot: Optional[Dict[str, Any]] = None
    last_seq: int = 0

    class Config:
        populate_by_name = True
        allow_population_by_field_name = True
