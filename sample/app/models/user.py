from datetime import datetime, timezone
from typing import Optional

from bson import ObjectId
from flask_login import UserMixin
from werkzeug.security import check_password_hash, generate_password_hash


class User(UserMixin):
    def __init__(self, doc: dict):
        self.id = str(doc["_id"])
        self.email = doc.get("email", "")
        self.first_name = doc.get("first_name", "")
        self.middle_name = doc.get("middle_name")
        self.last_name = doc.get("last_name", "")
        self.age = doc.get("age")
        self.role = doc.get("role", "")
        self.oauth_provider = doc.get("oauth_provider")
        self._doc = doc

    @property
    def full_name(self) -> str:
        parts = [self.first_name]
        if self.middle_name:
            parts.append(self.middle_name)
        parts.append(self.last_name)
        return " ".join(p for p in parts if p)

    @property
    def is_oauth_user(self) -> bool:
        return bool(self.oauth_provider)


class UserRepository:
    def __init__(self, db):
        self.collection = db.users
        self._ensure_indexes()

    def _ensure_indexes(self):
        self.collection.create_index("email", unique=True)
        try:
            self.collection.create_index(
                [("oauth_provider", 1), ("oauth_id", 1)],
                unique=True,
                partialFilterExpression={
                    "oauth_provider": {"$type": "string"},
                    "oauth_id": {"$type": "string"},
                },
            )
        except Exception:
            try:
                self.collection.drop_index("oauth_provider_1_oauth_id_1")
            except Exception:
                pass
            self.collection.create_index(
                [("oauth_provider", 1), ("oauth_id", 1)],
                unique=True,
                partialFilterExpression={
                    "oauth_provider": {"$type": "string"},
                    "oauth_id": {"$type": "string"},
                },
            )

    def find_by_id(self, user_id: str) -> Optional[User]:
        try:
            doc = self.collection.find_one({"_id": ObjectId(user_id)})
        except Exception:
            return None
        return User(doc) if doc else None

    def find_by_email(self, email: str) -> Optional[User]:
        doc = self.collection.find_one({"email": email.lower().strip()})
        return User(doc) if doc else None

    def find_by_oauth(self, provider: str, oauth_id: str) -> Optional[User]:
        doc = self.collection.find_one(
            {"oauth_provider": provider, "oauth_id": oauth_id}
        )
        return User(doc) if doc else None

    def email_exists(self, email: str) -> bool:
        return self.collection.count_documents({"email": email.lower().strip()}, limit=1) > 0

    def create_user(
        self,
        email: str,
        password: str,
        first_name: str,
        last_name: str,
        age: int,
        role: str,
        middle_name: Optional[str] = None,
    ) -> User:
        doc = {
            "email": email.lower().strip(),
            "password_hash": generate_password_hash(password),
            "first_name": first_name,
            "middle_name": middle_name,
            "last_name": last_name,
            "age": age,
            "role": role,
            "oauth_provider": None,
            "oauth_id": None,
            "created_at": datetime.now(timezone.utc),
        }
        result = self.collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return User(doc)

    def create_oauth_user(
        self,
        email: str,
        provider: str,
        oauth_id: str,
        first_name: str,
        last_name: str,
    ) -> User:
        doc = {
            "email": email.lower().strip(),
            "password_hash": None,
            "first_name": first_name,
            "middle_name": None,
            "last_name": last_name,
            "age": None,
            "role": None,
            "oauth_provider": provider,
            "oauth_id": oauth_id,
            "created_at": datetime.now(timezone.utc),
        }
        result = self.collection.insert_one(doc)
        doc["_id"] = result.inserted_id
        return User(doc)

    def link_oauth(self, user: User, provider: str, oauth_id: str):
        self.collection.update_one(
            {"_id": ObjectId(user.id)},
            {"$set": {"oauth_provider": provider, "oauth_id": oauth_id}},
        )

    def verify_password(self, user: User, password: str) -> bool:
        password_hash = user._doc.get("password_hash")
        if not password_hash:
            return False
        return check_password_hash(password_hash, password)
