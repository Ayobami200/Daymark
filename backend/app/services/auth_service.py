"""Authentication business logic."""

from uuid import UUID

from fastapi import HTTPException, status

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginRequest, RegisterRequest


class AuthService:
    """Handles registration, credential verification, and token issuance."""

    def __init__(self, user_repo: UserRepository) -> None:
        self.user_repo = user_repo

    async def register(self, payload: RegisterRequest) -> User:
        """Register a new user account if email is not already taken."""
        existing = await self.user_repo.get_by_email(payload.email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        password_hash = hash_password(payload.password)
        return await self.user_repo.create_with_preferences(
            email=payload.email,
            password_hash=password_hash,
            display_name=payload.display_name,
        )

    async def authenticate(self, payload: LoginRequest) -> User:
        """Verify user credentials and return the active user."""
        user = await self.user_repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This account is inactive.",
            )
        return user

    async def get_user_from_refresh_token(self, refresh_token: str | None) -> User:
        """Validate a refresh token and return the associated active user."""
        if not refresh_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Missing refresh token.",
            )
        user_id: UUID | None = decode_token(refresh_token, expected_type="refresh")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token.",
            )
        user = await self.user_repo.get_by_id(user_id)
        if user is None or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User account not found or inactive.",
            )
        return user

    @staticmethod
    def issue_tokens(user: User) -> tuple[str, str]:
        """Generate access and refresh JWTs for a user."""
        return create_access_token(user.id), create_refresh_token(user.id)
