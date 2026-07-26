from fastapi import APIRouter, Depends, status
from typing import List
from app.schemas.user import SessionResponse
from app.schemas.common import APIResponse
from app.services.session_service import session_service
from app.api.deps import get_current_user
from app.core.logging import logger

router = APIRouter()

@router.get("", response_model=APIResponse[List[SessionResponse]])
def list_active_sessions(current_user: dict = Depends(get_current_user)):
    sessions = session_service.get_user_sessions(current_user["id"])
    return APIResponse(data=sessions)

@router.post("/revoke/{session_id}", response_model=APIResponse[dict])
def revoke_device_session(
    session_id: str,
    current_user: dict = Depends(get_current_user)
):
    revoked = session_service.revoke_session(session_id, current_user["id"])
    if not revoked:
        return APIResponse(
            success=False,
            error={
                "code": "REVOCATION_FAILED",
                "message": "Could not revoke this device session. Session may already be expired."
            }
        )
    logger.info(f"User {current_user['email']} revoked session: {session_id}")
    return APIResponse(data={"message": f"Session {session_id} successfully revoked."})

@router.post("/revoke-all", response_model=APIResponse[dict])
def revoke_all_device_sessions(current_user: dict = Depends(get_current_user)):
    count = session_service.revoke_all_sessions(current_user["id"])
    logger.info(f"User {current_user['email']} revoked all ({count}) device sessions.")
    return APIResponse(data={"message": f"Successfully signed out of {count} other device sessions."})
