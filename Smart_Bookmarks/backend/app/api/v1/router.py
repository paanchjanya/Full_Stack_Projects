from fastapi import APIRouter
from app.api.v1.endpoints import auth, sessions, bookmarks, tags, clusters, analytics

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(sessions.router, prefix="/sessions", tags=["sessions"])
api_router.include_router(bookmarks.router, prefix="/bookmarks", tags=["bookmarks"])
api_router.include_router(tags.router, prefix="/tags", tags=["tags"])
api_router.include_router(clusters.router, prefix="/clusters", tags=["clusters"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
