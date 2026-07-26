from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

OperationType = Literal[
    "insert",
    "update",
    "delete",
    "move",
    "cursor_move",
    "presence",
]


class Operation(BaseModel):
    doc_id: str
    op_type: OperationType
    payload: dict[str, Any] = Field(default_factory=dict)
    user_id: str
    seq: int = 0
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class OperationOut(Operation):
    id: str | None = None
