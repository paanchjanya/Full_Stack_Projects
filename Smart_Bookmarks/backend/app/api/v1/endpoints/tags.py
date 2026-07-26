from fastapi import APIRouter, Depends
from typing import List
from app.schemas.bookmark import TagAnalyticItem
from app.schemas.common import APIResponse
from app.repositories.bookmark_repository import bookmark_repository
from app.api.deps import get_current_user

router = APIRouter()

@router.get("", response_model=APIResponse[List[TagAnalyticItem]])
def list_user_tags(current_user: dict = Depends(get_current_user)):
    tags = bookmark_repository.get_tag_analytics(current_user["id"], limit=30)
    return APIResponse(data=tags)
