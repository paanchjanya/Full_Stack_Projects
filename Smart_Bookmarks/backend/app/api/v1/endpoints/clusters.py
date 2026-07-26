from fastapi import APIRouter, Depends, BackgroundTasks
from typing import List
from app.schemas.bookmark import TopicClusterResponse
from app.schemas.common import APIResponse
from app.services.bookmark_service import bookmark_service
from app.services.clustering_service import clustering_service
from app.api.deps import get_current_user
from app.core.logging import logger

router = APIRouter()

@router.get("", response_model=APIResponse[List[TopicClusterResponse]])
def get_topic_clusters(current_user: dict = Depends(get_current_user)):
    topics = bookmark_service.get_topics(current_user["id"])
    return APIResponse(data=topics)

@router.post("/recluster", response_model=APIResponse[dict])
def trigger_reclustering(
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user)
):
    # Queue re-clustering asynchronously to prevent request blocking
    background_tasks.add_task(clustering_service.recluster_all_user_bookmarks, current_user["id"])
    logger.info(f"User {current_user['email']} triggered manual re-clustering task.")
    return APIResponse(data={"message": "Manual re-clustering task successfully queued."})
