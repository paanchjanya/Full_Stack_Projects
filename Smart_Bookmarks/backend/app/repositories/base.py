from bson import ObjectId
from typing import Dict, Any, List, Optional
from app.core.database import get_collection

class BaseRepository:
    def __init__(self, collection_name: str):
        self.collection_name = collection_name
        self.collection = get_collection(collection_name)

    def _normalize_id(self, doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if not doc:
            return None
        doc = dict(doc)
        if "_id" in doc:
            doc["id"] = str(doc["_id"])
            # Remove raw ObjectId so serialization to Pydantic/JSON is easy
            doc.pop("_id", None)
        return doc

    def get_by_id(self, id_str: str) -> Optional[Dict[str, Any]]:
        try:
            val_id = ObjectId(id_str) if ObjectId.is_valid(id_str) else id_str
            doc = self.collection.find_one({"_id": val_id})
            return self._normalize_id(doc)
        except Exception:
            return None

    def find_one(self, filter: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        doc = self.collection.find_one(filter)
        return self._normalize_id(doc)

    def find(self, filter: Dict[str, Any] = None, skip: int = 0, limit: int = 100, sort_by: str = None, sort_desc: bool = True) -> List[Dict[str, Any]]:
        filter = filter or {}
        cursor = self.collection.find(filter)
        
        if sort_by:
            direction = -1 if sort_desc else 1
            cursor = cursor.sort(sort_by, direction)
            
        cursor = cursor.skip(skip).limit(limit)
        return [self._normalize_id(doc) for doc in cursor]

    def insert(self, data: Dict[str, Any]) -> str:
        data_copy = dict(data)
        res = self.collection.insert_one(data_copy)
        return str(res.inserted_id)

    def update(self, id_str: str, update_data: Dict[str, Any]) -> bool:
        try:
            val_id = ObjectId(id_str) if ObjectId.is_valid(id_str) else id_str
            res = self.collection.update_one({"_id": val_id}, {"$set": update_data})
            return res.matched_count > 0
        except Exception:
            return False

    def delete(self, id_str: str) -> bool:
        try:
            val_id = ObjectId(id_str) if ObjectId.is_valid(id_str) else id_str
            res = self.collection.delete_one({"_id": val_id})
            return res.deleted_count > 0
        except Exception:
            return False

    def count(self, filter: Dict[str, Any] = None) -> int:
        filter = filter or {}
        return self.collection.count_documents(filter)
