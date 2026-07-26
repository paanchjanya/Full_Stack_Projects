from app.repositories.base import BaseRepository
from typing import Dict, Any, Optional

class UserRepository(BaseRepository):
    def __init__(self):
        super().__init__("users")

    def get_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        doc = self.collection.find_one({"email": email})
        return self._normalize_id(doc)
        
user_repository = UserRepository()
