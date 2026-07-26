from fastapi import Request
from app.core.config import settings
from app.core.exceptions import AuthException
from app.services.auth_service import auth_service

def get_current_user(request: Request) -> dict:
    # 1. Attempt extraction from HttpOnly Cookie
    token = request.cookies.get(settings.JWT_COOKIE_NAME)
    
    # 2. Fallback to standard Authorization Header
    if not token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            
    if not token:
        raise AuthException("Access token not found. Please log in.")
        
    # Verify and return active user profile
    return auth_service.verify_token(token)
