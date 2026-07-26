from fastapi import APIRouter, Request, Response, Depends, status
from app.schemas.user import UserResponse, MockLoginRequest
from app.schemas.common import APIResponse
from app.services.auth_service import auth_service
from app.services.session_service import session_service
from app.api.deps import get_current_user
from app.core.config import settings
from app.core.logging import logger

router = APIRouter()

def set_session_cookie(response: Response, token: str):
    response.set_cookie(
        key=settings.JWT_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=False,  # Set True in production over HTTPS
        samesite="lax",
        path="/",
        max_age=settings.SESSION_ABSOLUTE_TIMEOUT_HOURS * 3600
    )

@router.post("/mock-login", response_model=APIResponse[UserResponse])
def mock_login(
    request: Request,
    response: Response,
    body: MockLoginRequest
):
    user_agent = request.headers.get("User-Agent", "Unknown Browser")
    ip_address = request.client.host if request.client else "127.0.0.1"
    
    # Process login and create session
    auth_data = auth_service.authenticate_or_create_user(
        email=body.email,
        name=body.name,
        provider="mock",
        user_agent=user_agent,
        ip_address=ip_address
    )
    
    # Secure Cookie Binding
    set_session_cookie(response, auth_data["session"]["token"])
    
    logger.info(f"Successful mock authentication completed for {body.email}")
    return APIResponse(data=auth_data["user"])

@router.get("/session", response_model=APIResponse[UserResponse])
def get_session(current_user: dict = Depends(get_current_user)):
    return APIResponse(data=current_user)

@router.post("/logout", response_model=APIResponse[dict])
def logout(request: Request, response: Response):
    # Extract token
    token = request.cookies.get(settings.JWT_COOKIE_NAME)
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            
    if token:
        try:
            # Revoke session in database
            import jwt
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            session_id = payload.get("jti")
            user_id = payload.get("sub")
            if session_id and user_id:
                session_service.revoke_session(session_id, user_id)
        except Exception:
            pass
            
    # Explicitly clear cookie flags
    response.delete_cookie(key=settings.JWT_COOKIE_NAME, path="/")
    logger.info("User session closed and cookies deleted.")
    return APIResponse(data={"message": "Logged out successfully."})

@router.get("/sso/{provider}", response_model=APIResponse[dict])
def sso_login(provider: str):
    # Simulate SSO Auth portal
    redirect_url = auth_service.get_oauth_redirect_url(provider)
    return APIResponse(data={"url": redirect_url})

@router.get("/callback")
def sso_callback(
    request: Request,
    response: Response,
    code: str,
    provider: str = None,
    state: str = None
):
    user_agent = request.headers.get("User-Agent", "Unknown Browser")
    ip_address = request.client.host if request.client else "127.0.0.1"
    
    # Resolve provider from query parameter or OAuth state
    resolved_provider = provider or state or "google"
    
    # Process login and create session
    auth_data = auth_service.verify_oauth_callback(
        provider=resolved_provider,
        code=code,
        user_agent=user_agent,
        ip_address=ip_address
    )
    
    # Provide a simple HTML meta redirect back to the home page Dashboard on the frontend
    from fastapi.responses import HTMLResponse
    html_response = HTMLResponse(
        content=f'<html><head><meta http-equiv="refresh" content="0; url=http://localhost:3000/" /></head><body>Logging in...</body></html>'
    )
    
    # Bind Cookie directly onto the returned response object
    set_session_cookie(html_response, auth_data["session"]["token"])
    
    return html_response
