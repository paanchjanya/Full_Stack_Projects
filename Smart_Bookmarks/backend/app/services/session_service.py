import jwt
import uuid
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from user_agents import parse
from app.core.config import settings
from app.core.logging import logger
from app.core.exceptions import AuthException
from app.repositories.session_repository import session_repository

class SessionService:
    def parse_user_agent(self, user_agent_str: str) -> Dict[str, str]:
        if not user_agent_str:
            return {"device": "Unknown Device", "browser": "Unknown Browser", "os": "Unknown OS"}
        try:
            ua = parse(user_agent_str)
            browser = f"{ua.browser.family} {ua.browser.version_string}".strip()
            os_name = f"{ua.os.family} {ua.os.version_string}".strip()
            
            # Formulate friendly device name
            if ua.is_mobile:
                device_type = f"Mobile ({ua.device.model or ua.device.family})"
            elif ua.is_tablet:
                device_type = f"Tablet ({ua.device.model or ua.device.family})"
            elif ua.is_pc:
                device_type = "Desktop PC"
            elif ua.is_bot:
                device_type = "Automated Bot"
            else:
                device_type = "Unknown Device"
                
            return {
                "device": device_type,
                "browser": browser,
                "os": os_name
            }
        except Exception as e:
            logger.warning(f"Error parsing user-agent string: {str(e)}")
            return {"device": "Generic Device", "browser": "Unknown Browser", "os": "Unknown OS"}

    def create_session(
        self,
        user_id: str,
        user_agent_str: str,
        ip_address: str
    ) -> Dict[str, Any]:
        # Generate new session UUID
        session_id = str(uuid.uuid4())
        
        # Parse Device / OS info
        device_info = self.parse_user_agent(user_agent_str)
        
        now = datetime.utcnow()
        idle_expiry = now + timedelta(minutes=settings.SESSION_IDLE_TIMEOUT_MINS)
        abs_expiry = now + timedelta(hours=settings.SESSION_ABSOLUTE_TIMEOUT_HOURS)
        
        # The session will expire at the absolute timeout limit
        # The idle check will be validated dynamically against `last_active`
        session_doc = {
            "_id": session_id,
            "user_id": user_id,
            "device_name": device_info["device"],
            "browser": device_info["browser"],
            "os": device_info["os"],
            "ip_address": ip_address,
            "location": "Local Host" if ip_address in ("127.0.0.1", "::1") else "Remote Node",
            "created_at": now.isoformat() if hasattr(now, "isoformat") else now,
            "last_active": now.isoformat() if hasattr(now, "isoformat") else now,
            "expires_at": abs_expiry.isoformat() if hasattr(abs_expiry, "isoformat") else abs_expiry,
            "is_revoked": False
        }
        
        session_repository.insert(session_doc)
        
        # Create JWT payload signed by backend
        payload = {
            "sub": user_id,
            "jti": session_id,
            "exp": abs_expiry
        }
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
        
        logger.info(f"Created device session {session_id} for user {user_id}", extra={"extra_data": device_info})
        return {"session_id": session_id, "token": token, "expires_at": abs_expiry}

    def verify_session(self, token: str) -> Dict[str, Any]:
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            user_id = payload.get("sub")
            session_id = payload.get("jti")
            
            if not user_id or not session_id:
                raise AuthException("Malformed token payloads.")
        except jwt.ExpiredSignatureError:
            raise AuthException("Session token has expired.")
        except jwt.PyJWTError:
            raise AuthException("Invalid session signatures.")

        # Check DB to verify session has not been revoked
        session = session_repository.get_by_id(session_id)
        if not session:
            raise AuthException("Session no longer active.")
            
        if session.get("is_revoked"):
            raise AuthException("Session has been explicitly revoked.")
            
        # Verify Session Expiry
        now = datetime.utcnow()
        expires_at = session.get("expires_at")
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
            
        if expires_at and expires_at < now:
            session_repository.revoke_session(session_id)
            raise AuthException("Session absolute duration has expired.")
            
        # Verify Idle Timeout
        last_active = session.get("last_active")
        if isinstance(last_active, str):
            last_active = datetime.fromisoformat(last_active)
            
        if last_active and (now - last_active) > timedelta(minutes=settings.SESSION_IDLE_TIMEOUT_MINS):
            session_repository.revoke_session(session_id)
            logger.info(f"Revoking session {session_id} due to idle timeout.")
            raise AuthException("Session expired due to inactivity.")
            
        # Update last active timestamp to slide the idle timeout forward
        session_repository.update(session_id, {"last_active": now.isoformat() if hasattr(now, "isoformat") else now})
        return session

    def get_user_sessions(self, user_id: str) -> List[Dict[str, Any]]:
        return session_repository.get_active_sessions_by_user(user_id)

    def revoke_session(self, session_id: str, user_id: str) -> bool:
        session = session_repository.get_by_id(session_id)
        if session and session.get("user_id") == user_id:
            logger.info(f"Revoking session {session_id} for user {user_id}")
            return session_repository.revoke_session(session_id)
        return False

    def revoke_all_sessions(self, user_id: str) -> int:
        logger.info(f"Revoking all active sessions for user {user_id}")
        return session_repository.revoke_all_user_sessions(user_id)

session_service = SessionService()
