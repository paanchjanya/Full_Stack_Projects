import requests
from datetime import datetime
from typing import Dict, Any, Optional
from app.repositories.user_repository import user_repository
from app.services.session_service import session_service
from app.core.config import settings
from app.core.exceptions import AuthException, ValidationException
from app.core.logging import logger

class AuthService:
    def get_oauth_redirect_url(self, provider: str) -> str:
        # If Google credentials are provided in the environment/env file, redirect to Google SSO portal
        if provider == "google" and settings.GOOGLE_CLIENT_ID:
            redirect_uri = "http://localhost:8000/api/v1/auth/callback"
            logger.info("Redirecting user login to Google OIDC OAuth authorization portal.")
            return (
                f"https://accounts.google.com/o/oauth2/v2/auth?"
                f"client_id={settings.GOOGLE_CLIENT_ID}&"
                f"redirect_uri={redirect_uri}&"
                f"response_type=code&"
                f"scope=openid%20email%20profile&"
                f"state=google"
            )
            
        # Fallback to simulated SSO Callback route
        logger.info(f"Using mock callback redirect for: {provider}")
        return f"/api/v1/auth/callback?provider={provider}&code=mock_code_123"

    def verify_oauth_callback(
        self,
        provider: str,
        code: str,
        user_agent: str,
        ip_address: str
    ) -> Dict[str, Any]:
        
        if not code:
            raise AuthException("Authorization code not provided.")
            
        # If provider matches google and credentials are set, run official OAuth verification
        if provider == "google" and settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET:
            try:
                # 1. Exchange the Authorization Code for an Access Token
                token_url = "https://oauth2.googleapis.com/token"
                token_data = {
                    "code": code,
                    "client_id": settings.GOOGLE_CLIENT_ID,
                    "client_secret": settings.GOOGLE_CLIENT_SECRET,
                    "redirect_uri": "http://localhost:8000/api/v1/auth/callback",
                    "grant_type": "authorization_code"
                }
                
                logger.info("Exchanging OIDC code for active access tokens at googleapis...")
                token_res = requests.post(token_url, data=token_data, timeout=8)
                token_res.raise_for_status()
                tokens = token_res.json()
                
                access_token = tokens.get("access_token")
                if not access_token:
                    raise AuthException("Access token missing from Google payload response.")
                    
                # 2. Fetch User Profile info from Google's Userinfo API
                userinfo_url = "https://www.googleapis.com/oauth2/v3/userinfo"
                headers = {"Authorization": f"Bearer {access_token}"}
                userinfo_res = requests.get(userinfo_url, headers=headers, timeout=8)
                userinfo_res.raise_for_status()
                profile = userinfo_res.json()
                
                email = profile.get("email")
                name = profile.get("name") or profile.get("given_name") or "Google User"
                
                if not email:
                    raise AuthException("Email permission scope not granted by Google client account.")
                    
                logger.info(f"Verified Google SSO credentials for: {email}")
                return self.authenticate_or_create_user(email, name, "google", user_agent, ip_address)
                
            except Exception as e:
                logger.error(f"Google OIDC token exchange failed: {str(e)}", exc_info=True)
                raise AuthException(f"Google authentication failed: {str(e)}")
        
        # Simulated profile details fallback (if credentials are empty)
        email = f"demo_{provider}@smartbookmarks.local"
        name = f"Demo User ({provider.capitalize()})"
        
        return self.authenticate_or_create_user(email, name, provider, user_agent, ip_address)

    def authenticate_or_create_user(
        self,
        email: str,
        name: str,
        provider: str,
        user_agent: str,
        ip_address: str
    ) -> Dict[str, Any]:
        
        if not email or "@" not in email:
            raise ValidationException("Valid email required.")
            
        user = user_repository.get_by_email(email)
        if not user:
            logger.info(f"Registering new user: {email} via {provider}")
            user_doc = {
                "email": email,
                "name": name,
                "provider": provider,
                "created_at": datetime.utcnow().isoformat() if hasattr(datetime, "isoformat") else datetime.utcnow()
            }
            user_id = user_repository.insert(user_doc)
            user = user_repository.get_by_id(user_id)
        else:
            logger.info(f"Logging in existing user: {email}")
            
        # Delegate session creation
        session_info = session_service.create_session(
            user_id=user["id"],
            user_agent_str=user_agent,
            ip_address=ip_address
        )
        
        return {
            "user": user,
            "session": session_info
        }

    def verify_token(self, token: str) -> Dict[str, Any]:
        session = session_service.verify_session(token)
        user = user_repository.get_by_id(session["user_id"])
        if not user:
            raise AuthException("User associated with this session no longer exists.")
        return user

auth_service = AuthService()
