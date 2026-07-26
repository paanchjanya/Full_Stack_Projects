import time
import json
import os
from datetime import datetime
from bson import ObjectId
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError
from app.core.config import settings
from app.core.logging import logger

class MockCollection:
    def __init__(self, filename: str):
        self.filename = filename
        self._load()

    def _load(self):
        if os.path.exists(self.filename):
            try:
                with open(self.filename, 'r', encoding='utf-8') as f:
                    self.data = json.load(f)
            except Exception:
                self.data = {}
        else:
            self.data = {}

    def _save(self):
        try:
            with open(self.filename, 'w', encoding='utf-8') as f:
                json.dump(self.data, f, default=str, indent=2)
        except Exception as e:
            logger.error(f"Failed to write mock database: {str(e)}")

    def insert_one(self, document: dict):
        doc = dict(document)
        if "_id" not in doc:
            doc["_id"] = str(ObjectId())
        elif isinstance(doc["_id"], ObjectId):
            doc["_id"] = str(doc["_id"])
        
        self.data[doc["_id"]] = doc
        self._save()
        
        class InsertOneResult:
            inserted_id = doc["_id"]
        return InsertOneResult()

    def find_one(self, filter: dict):
        self._load()
        for doc in self.data.values():
            match = True
            for k, v in filter.items():
                # Simple matching
                if k == "_id" and isinstance(v, ObjectId):
                    v = str(v)
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                return doc
        return None

    def find(self, filter: dict = None, projection: dict = None):
        self._load()
        filter = filter or {}
        results = []
        for doc in self.data.values():
            match = True
            for k, v in filter.items():
                if k == "_id" and isinstance(v, ObjectId):
                    v = str(v)
                # Support dictionary matching for sub-operators like $in or $regex
                val = doc.get(k)
                if isinstance(v, dict):
                    for op, op_val in v.items():
                        if op == "$in" and val not in op_val:
                            match = False
                        elif op == "$regex" and (not isinstance(val, str) or op_val.lower() not in val.lower()):
                            # Basic case-insensitive containment for mock regex
                            match = False
                elif val != v:
                    match = False
                    break
            if match:
                results.append(dict(doc))
        
        # Simple mock cursor
        class MockCursor:
            def __init__(self, data_list):
                self.data_list = data_list
                self._sort_key = None
                self._sort_dir = 1
                self._skip_val = 0
                self._limit_val = None

            def sort(self, key, direction=1):
                self._sort_key = key
                self._sort_dir = direction
                # Sorting logic
                rev = (direction == -1)
                try:
                    self.data_list.sort(key=lambda x: x.get(self._sort_key) or datetime.min, reverse=rev)
                except Exception:
                    pass
                return self

            def skip(self, value):
                self._skip_val = value
                return self

            def limit(self, value):
                self._limit_val = value
                return self

            def __iter__(self):
                data = self.data_list[self._skip_val:]
                if self._limit_val is not None:
                    data = data[:self._limit_val]
                return iter(data)

            def to_list(self, length=None):
                data = self.data_list[self._skip_val:]
                if self._limit_val is not None:
                    data = data[:self._limit_val]
                if length is not None:
                    data = data[:length]
                return data

        return MockCursor(results)

    def update_one(self, filter: dict, update: dict):
        self._load()
        doc = self.find_one(filter)
        if not doc:
            class MockUpdateResult:
                matched_count = 0
                modified_count = 0
            return MockUpdateResult()
        
        doc_id = doc["_id"]
        
        # Apply operators
        if "$set" in update:
            for k, v in update["$set"].items():
                if isinstance(v, datetime):
                    v = v.isoformat()
                self.data[doc_id][k] = v
        if "$unset" in update:
            for k in update["$unset"]:
                self.data[doc_id].pop(k, None)
                
        self._save()
        
        class MockUpdateResult:
            matched_count = 1
            modified_count = 1
        return MockUpdateResult()

    def delete_one(self, filter: dict):
        self._load()
        doc = self.find_one(filter)
        if not doc:
            class MockDeleteResult:
                deleted_count = 0
            return MockDeleteResult()
            
        doc_id = doc["_id"]
        del self.data[doc_id]
        self._save()
        
        class MockDeleteResult:
            deleted_count = 1
        return MockDeleteResult()

    def delete_many(self, filter: dict):
        self._load()
        docs_to_delete = []
        for doc in self.data.values():
            match = True
            for k, v in filter.items():
                if k == "_id" and isinstance(v, ObjectId):
                    v = str(v)
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                docs_to_delete.append(doc["_id"])
                
        for doc_id in docs_to_delete:
            del self.data[doc_id]
            
        if docs_to_delete:
            self._save()
            
        class MockDeleteResult:
            deleted_count = len(docs_to_delete)
        return MockDeleteResult()

    def count_documents(self, filter: dict):
        self._load()
        count = 0
        for doc in self.data.values():
            match = True
            for k, v in filter.items():
                if k == "_id" and isinstance(v, ObjectId):
                    v = str(v)
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                count += 1
        return count


class MockMongoDatabase:
    def __init__(self, data_dir="data"):
        os.makedirs(data_dir, exist_ok=True)
        self.users = MockCollection(os.path.join(data_dir, "users.json"))
        self.bookmarks = MockCollection(os.path.join(data_dir, "bookmarks.json"))
        self.sessions = MockCollection(os.path.join(data_dir, "sessions.json"))
        
    def __getitem__(self, collection_name: str):
        if collection_name == "users":
            return self.users
        elif collection_name == "bookmarks":
            return self.bookmarks
        elif collection_name == "sessions":
            return self.sessions
        else:
            # Dynamically create fallback file
            return MockCollection(f"data/{collection_name}.json")


# Global database client and collections
db = None
is_mock_db = False

def init_db():
    global db, is_mock_db
    logger.info("Initializing database connection...")
    
    # Try to connect to real MongoDB
    client = None
    retries = 3
    for attempt in range(1, retries + 1):
        try:
            client = MongoClient(settings.MONGO_URI, serverSelectionTimeoutMS=2000)
            # Force a connection check
            client.admin.command("ping")
            db = client[settings.DB_NAME]
            is_mock_db = False
            logger.info("Successfully connected to MongoDB!")
            break
        except (ConnectionFailure, ServerSelectionTimeoutError) as e:
            logger.warning(f"MongoDB connection attempt {attempt} failed: {str(e)}")
            if attempt < retries:
                time.sleep(1)
                
    if db is None:
        logger.warning("All MongoDB connection attempts failed. Falling back to local JSON database system!")
        db = MockMongoDatabase()
        is_mock_db = True
    else:
        # Create indexes for MongoDB collections
        try:
            db.users.create_index("email", unique=True)
            db.sessions.create_index("user_id")
            db.sessions.create_index("expires_at", expireAfterSeconds=0) # Auto expire sessions
            db.bookmarks.create_index("user_id")
            
            # Create text index on bookmarks for full-text search
            db.bookmarks.create_index(
                [
                    ("title", "text"),
                    ("description", "text"),
                    ("clean_text", "text"),
                    ("tags", "text")
                ],
                name="bookmark_text_search_index",
                weights={
                    "title": 10,
                    "tags": 5,
                    "description": 3,
                    "clean_text": 1
                }
            )
            logger.info("MongoDB database indexes successfully created/verified.")
        except Exception as e:
            logger.error(f"Error creating MongoDB indexes: {str(e)}")

# Initialize DB on import
init_db()

def get_collection(name: str):
    global db
    if db is None:
        init_db()
    return db[name]
