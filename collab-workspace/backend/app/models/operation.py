from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, Field

class Operation(BaseModel):
    doc_id: str
    op_type: Literal["insert", "update", "delete", "move", "cursor_move", "presence"]
    payload: dict
    user_id: str
    seq: Optional[int] = None
    timestamp: Optional[datetime] = None

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }
