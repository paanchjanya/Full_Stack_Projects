from fastapi import APIRouter, Depends
from app.schemas.bookmark import DashboardAnalyticsResponse
from app.schemas.common import APIResponse
from app.services.bookmark_service import bookmark_service
from app.api.deps import get_current_user

router = APIRouter()

@router.get("/dashboard", response_model=APIResponse[DashboardAnalyticsResponse])
def get_dashboard_analytics(current_user: dict = Depends(get_current_user)):
    analytics = bookmark_service.get_dashboard_analytics(current_user["id"])
    return APIResponse(data=analytics)
