from fastapi import APIRouter, Request, Depends, BackgroundTasks, Query, status
from typing import List, Optional
from app.schemas.bookmark import (
    BookmarkCreateRequest, 
    BookmarkUpdateRequest, 
    BookmarkResponse, 
    BookmarkSearchResponse
)
from app.schemas.common import APIResponse
from app.services.bookmark_service import bookmark_service
from app.api.deps import get_current_user
from app.core.logging import logger

router = APIRouter()

@router.post("", response_model=APIResponse[BookmarkResponse], status_code=status.HTTP_201_CREATED)
def create_bookmark(
    body: BookmarkCreateRequest,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    bookmark = bookmark_service.create_bookmark(
        url=body.url,
        user_id=current_user["id"],
        background_tasks=background_tasks
    )
    return APIResponse(data=bookmark)

@router.get("", response_model=APIResponse[BookmarkSearchResponse])
def search_bookmarks(
    query: Optional[str] = Query(None, description="Fuzzy match search term"),
    tags: Optional[str] = Query(None, description="Comma-separated list of tags"),
    domain: Optional[str] = Query(None, description="Filter by domain name"),
    favorite_status: Optional[bool] = Query(None, description="Filter by favorite flag"),
    archived_status: Optional[bool] = Query(None, description="Filter by archived flag"),
    read_status: Optional[str] = Query(None, description="Filter by status: unread, reading, read"),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    # Parse tag lists
    parsed_tags = [t.strip().lower() for t in tags.split(",") if t.strip()] if tags else None
    
    bookmarks, total = bookmark_service.search_bookmarks(
        user_id=current_user["id"],
        query=query,
        tags=parsed_tags,
        domain=domain,
        favorite_status=favorite_status,
        archived_status=archived_status,
        read_status=read_status,
        skip=skip,
        limit=limit
    )
    
    search_data = BookmarkSearchResponse(
        bookmarks=bookmarks,
        total=total,
        skip=skip,
        limit=limit
    )
    return APIResponse(data=search_data)

@router.get("/{bookmark_id}", response_model=APIResponse[BookmarkResponse])
def get_bookmark(
    bookmark_id: str,
    current_user: dict = Depends(get_current_user)
):
    bookmark = bookmark_service.get_bookmark(bookmark_id, current_user["id"])
    return APIResponse(data=bookmark)

@router.put("/{bookmark_id}", response_model=APIResponse[BookmarkResponse])
def update_bookmark(
    bookmark_id: str,
    body: BookmarkUpdateRequest,
    current_user: dict = Depends(get_current_user)
):
    # Retrieve dictionary of non-null body arguments
    updates = body.dict(exclude_unset=True)
    updated = bookmark_service.update_bookmark(bookmark_id, current_user["id"], updates)
    return APIResponse(data=updated)

@router.delete("/{bookmark_id}", response_model=APIResponse[dict])
def delete_bookmark(
    bookmark_id: str,
    current_user: dict = Depends(get_current_user)
):
    bookmark_service.delete_bookmark(bookmark_id, current_user["id"])
    return APIResponse(data={"message": "Bookmark successfully deleted."})
