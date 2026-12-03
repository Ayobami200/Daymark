"""Authentication and user response schemas."""

from datetime import datetime, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class RegisterRequest(BaseModel):
    """Payload to register a new user."""

    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=1, max_length=120)


class LoginRequest(BaseModel):
    """Payload to authenticate an existing user."""

    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserPreferencesOut(BaseModel):
    """Serialized user preferences."""

    model_config = ConfigDict(from_attributes=True)

    timezone: str
    default_wake_time: time | None
    default_bed_time: time | None
    ai_enabled: bool
    ui_settings: dict


class UserOut(BaseModel):
    """Serialized public user profile."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    display_name: str
    is_active: bool
    created_at: datetime
    preferences: UserPreferencesOut | None = None


class TokenResponse(BaseModel):
    """Access token and user profile returned on auth success."""

    access_token: str
    token_type: str = "bearer"
    user: UserOut
