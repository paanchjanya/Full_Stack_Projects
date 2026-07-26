from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.db import client, ensure_indexes
from app.routes.documents import router as documents_router
from app.ws.router import router as websocket_router

app = FastAPI(title="Collaborative Notes and Whiteboard Sync Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents_router)
app.include_router(websocket_router)


@app.on_event("startup")
async def on_startup() -> None:
    await ensure_indexes()


@app.on_event("shutdown")
async def on_shutdown() -> None:
    client.close()


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
