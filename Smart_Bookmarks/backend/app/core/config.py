import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Bookmarks API"
    API_V1_STR: str = "/api/v1"
    
    # Database
    MONGO_URI: str = "mongodb://localhost:27017"
    DB_NAME: str = "smart_bookmarks"
    
    # Security
    SECRET_KEY: str = "supersecretkeychangeinproduction1234567890abcdef"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    SESSION_IDLE_TIMEOUT_MINS: int = 15
    SESSION_ABSOLUTE_TIMEOUT_HOURS: int = 4
    JWT_COOKIE_NAME: str = "sb_session"
    
    # Rate Limiting
    RATE_LIMIT_CALLS: int = 60  # per minute
    
    # OAuth Provider Credentials (Optional, defaults to mock if not configured)
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GITHUB_CLIENT_ID: Optional[str] = None
    GITHUB_CLIENT_SECRET: Optional[str] = None
    MICROSOFT_CLIENT_ID: Optional[str] = None
    MICROSOFT_CLIENT_SECRET: Optional[str] = None
    
    # Enable mock authentication for ease of demonstration/local running
    ENABLE_MOCK_AUTH: bool = True

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()
