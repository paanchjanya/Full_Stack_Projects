from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db import get_db
from app.routes.documents import router as documents_router
from app.ws.router import router as ws_router

app = FastAPI(
    title="Real-Time Collaborative Notes/Whiteboard Sync Server",
    description="FastAPI + WebSockets + MongoDB backend for real-time document synchronization.",
    version="1.0.0"
)

# Enable CORS for Next.js frontend on localhost:3000
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup DB index setup
@app.on_event("startup")
async def startup_db_client():
    db = get_db()
    # Create compound index (doc_id, seq) ascending for fast lookups on reconnect
    await db.operations.create_index([("doc_id", 1), ("seq", 1)], unique=True)
    # Index on created_by for listing user documents
    await db.documents.create_index([("created_by", 1)])
    print("Database connection initialised and indexes created successfully.")

# Mount routers
app.include_router(documents_router)
# WebSocket routing is mapped to the main app directly
app.include_router(ws_router)

@app.get("/")
def read_root():
    return {"status": "running", "service": "collaborative-sync-backend"}
