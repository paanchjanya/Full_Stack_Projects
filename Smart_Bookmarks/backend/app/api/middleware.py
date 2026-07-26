import time
from fastapi import Request, Response, status
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from typing import Dict, List
from app.core.config import settings
from app.core.logging import logger

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        
        # Enforce OWASP security headers
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        
        # Centralized Content Security Policy (CSP)
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: https:; "
            "connect-src 'self';"
        )
        
        # HSTS if not running on local dev
        if request.url.scheme == "https":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
            
        return response

class RateLimitMiddleware(BaseHTTPMiddleware):
    def __init__(self, app):
        super().__init__(app)
        # Store IPs: [timestamp1, timestamp2, ...]
        self.request_records: Dict[str, List[float]] = {}

    async def dispatch(self, request: Request, call_next) -> Response:
        client_ip = request.client.host if request.client else "unknown"
        now = time.time()
        
        # Bypass rate limit for local docs or options checks
        if request.method == "OPTIONS" or "/docs" in request.url.path or "/openapi.json" in request.url.path:
            return await call_next(request)
            
        # Initialize record
        if client_ip not in self.request_records:
            self.request_records[client_ip] = []
            
        # Clean timestamps older than 60 seconds (sliding window)
        self.request_records[client_ip] = [
            t for t in self.request_records[client_ip] if now - t < 60.0
        ]
        
        # Rate limit checks
        if len(self.request_records[client_ip]) >= settings.RATE_LIMIT_CALLS:
            logger.warning(f"Rate limit exceeded for IP: {client_ip} on {request.url.path}")
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={
                    "success": False,
                    "error": {
                        "code": "TOO_MANY_REQUESTS",
                        "message": "Too many requests. Please slow down and try again in a minute.",
                        "details": {"retry_after": "60s"}
                    }
                }
            )
            
        # Log current hit
        self.request_records[client_ip].append(now)
        return await call_next(request)
