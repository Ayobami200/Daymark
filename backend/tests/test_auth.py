"""Unit tests for security utilities and authentication service."""

from datetime import UTC, datetime
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.models.user import User, UserPreferences
from app.schemas.auth import LoginRequest, RegisterRequest
from app.services.auth_service import AuthService


class _InMemoryUserRepo:
    def __init__(self) -> None:
        self.users_by_email: dict[str, User] = {}
        self.users_by_id: dict = {}

    async def get_by_email(self, email: str) -> User | None:
        return self.users_by_email.get(email.lower().strip())

    async def get_by_id(self, user_id) -> User | None:
        return self.users_by_id.get(user_id)

    async def create_with_preferences(
        self, *, email: str, password_hash: str, display_name: str
    ) -> User:
        user_id = uuid4()
        now = datetime.now(UTC)
        user = User(
            id=user_id,
            email=email.lower().strip(),
            password_hash=password_hash,
            display_name=display_name.strip(),
            is_active=True,
            created_at=now,
            updated_at=now,
        )
        user.preferences = UserPreferences(
            id=uuid4(),
            user_id=user_id,
            timezone="UTC",
            ai_enabled=False,
            ui_settings={},
        )
        self.users_by_email[user.email] = user
        self.users_by_id[user.id] = user
        return user


def test_argon2_password_hashing() -> None:
    hashed = hash_password("StrongPass123!")
    assert hashed.startswith("$argon2")
    assert verify_password("StrongPass123!", hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_jwt_token_creation_and_type_enforcement() -> None:
    uid = uuid4()
    access = create_access_token(uid)
    refresh = create_refresh_token(uid)

    assert decode_token(access, expected_type="access") == uid
    assert decode_token(access, expected_type="refresh") is None
    assert decode_token(refresh, expected_type="refresh") == uid
    assert decode_token(refresh, expected_type="access") is None
    assert decode_token("not-a-jwt", expected_type="access") is None


@pytest.mark.asyncio
async def test_register_and_login_flow() -> None:
    repo = _InMemoryUserRepo()
    service = AuthService(repo)  # type: ignore[arg-type]

    user = await service.register(
        RegisterRequest(
            email="Test@Example.com",
            password="SecurePassword123",
            display_name="Ayobami",
        )
    )
    assert user.email == "test@example.com"
    assert user.preferences.ai_enabled is False

    with pytest.raises(HTTPException) as exc_dup:
        await service.register(
            RegisterRequest(
                email="test@example.com",
                password="SecurePassword123",
                display_name="Ayobami",
            )
        )
    assert exc_dup.value.status_code == 409

    authed = await service.authenticate(
        LoginRequest(email="test@example.com", password="SecurePassword123")
    )
    assert authed.id == user.id

    with pytest.raises(HTTPException) as exc_bad:
        await service.authenticate(
            LoginRequest(email="test@example.com", password="WrongPassword")
        )
    assert exc_bad.value.status_code == 401

    access, refresh = service.issue_tokens(authed)
    assert decode_token(access, "access") == user.id
    refreshed_user = await service.get_user_from_refresh_token(refresh)
    assert refreshed_user.id == user.id
