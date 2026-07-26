from app.repositories.base import BaseRepository
from datetime import datetime
from typing import List, Dict, Any

class SessionRepository(BaseRepository):
    def __init__(self):
        super().__init__("sessions")

    def get_active_sessions_by_user(self, user_id: str) -> List[Dict[str, Any]]:
        filter_query = {
            "user_id": user_id,
            "expires_at": {"$gt": datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()},
            "is_revoked": {"$ne": True}
        }
        # In mock database values are stored as string.
        # Let's handle both datetime objects and ISO strings.
        # We can construct a filter that matches the appropriate backend format.
        now = datetime.utcnow()
        cursor = self.collection.find({
            "user_id": user_id,
            "is_revoked": {"$ne": True}
        })
        
        active_sessions = []
        for doc in cursor:
            # Handle string vs datetime for expires_at comparison
            expires = doc.get("expires_at")
            if isinstance(expires, str):
                try:
                    expires = datetime.fromisoformat(expires)
                except Exception:
                    continue
            if expires and expires > now:
                active_sessions.append(self._normalize_id(doc))
                
        return active_sessions

    def revoke_session(self, session_id: str) -> bool:
        res = self.collection.update_one({"_id": session_id}, {"$set": {"is_revoked": True}})
        return res.matched_count > 0

    def revoke_all_user_sessions(self, user_id: str) -> int:
        res = self.collection.update_many(
            {"user_id": user_id, "is_revoked": {"$ne": True}},
            {"$set": {"is_revoked": True}}
        )
        return getattr(res, "modified_count", 0)
        
session_repository = SessionRepository()
