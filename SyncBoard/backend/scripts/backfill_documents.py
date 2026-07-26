import asyncio
import hashlib

from app.db import db

AVATAR_COLORS = [
    "#F5D949",
    "#F5A9C8",
    "#A9D9F5",
    "#0E7C66",
    "#1B4DFF",
    "#B5654A",
]


def doc_type_from_legacy(document_type: str | None) -> str:
    return "whiteboard" if document_type == "board" else "note"


def user_color(user_id: str) -> str:
    digest = hashlib.sha256(user_id.encode("utf-8")).hexdigest()
    return AVATAR_COLORS[int(digest[:8], 16) % len(AVATAR_COLORS)]


async def main() -> None:
    updated = 0
    async for document in db.documents.find({}):
        created_by = document.get("created_by", "unknown")
        defaults = {
            "doc_type": doc_type_from_legacy(document.get("type")),
            "type": document.get("type") or "note",
            "tags": [],
            "starred": False,
            "progress": None,
            "color": None,
            "collaborators": [created_by],
            "user_colors": {created_by: user_color(created_by)},
        }
        set_fields = {
            key: value
            for key, value in defaults.items()
            if key not in document
        }

        if set_fields:
            await db.documents.update_one(
                {"_id": document["_id"]},
                {"$set": set_fields},
            )
            updated += 1

    print(f"Backfilled {updated} document(s).")


if __name__ == "__main__":
    asyncio.run(main())
