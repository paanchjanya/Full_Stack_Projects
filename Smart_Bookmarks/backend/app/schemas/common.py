from pydantic import BaseModel
from typing import Generic, TypeVar, Optional, Dict, Any

T = TypeVar('T')

class APIResponse(BaseModel, Generic[T]):
    success: bool = True
    data: Optional[T] = None
    error: Optional[Dict[str, Any]] = None
