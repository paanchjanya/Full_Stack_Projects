import os

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DATABASE_NAME = "collab_app"

client: AsyncIOMotorClient = AsyncIOMotorClient(MONGO_URI)
db: AsyncIOMotorDatabase = client[DATABASE_NAME]


async def ensure_indexes() -> None:
    """Create indexes required by the realtime sync paths."""
    await db.operations.create_index([("doc_id", 1), ("seq", 1)], unique=True)
    await db.documents.create_index([("created_by", 1), ("updated_at", -1)])
