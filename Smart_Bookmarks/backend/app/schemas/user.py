from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    name: str
    provider: str
    created_at: datetime

    class Config:
        from_attributes = True

class SessionResponse(BaseModel):
    id: str
    user_id: str
    device_name: str
    browser: str
    os: str
    ip_address: str
    location: str
    created_at: datetime
    last_active: datetime
    expires_at: datetime

    class Config:
        from_attributes = True

class MockLoginRequest(BaseModel):
    email: EmailStr
    name: str
