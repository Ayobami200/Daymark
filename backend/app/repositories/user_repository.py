"""User data access repository."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.user import User, UserPreferences


class UserRepository:
    """Encapsulates all database operations for User and UserPreferences."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_by_email(self, email: str) -> User | None:
        """Fetch a user by normalized email, including preferences."""
        stmt = (
            select(User)
            .options(selectinload(User.preferences))
            .where(User.email == email.lower().strip())
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Fetch a user by UUID, including preferences."""
        stmt = (
            select(User)
            .options(selectinload(User.preferences))
            .where(User.id == user_id)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_with_preferences(
        self,
        *,
        email: str,
        password_hash: str,
        display_name: str,
    ) -> User:
        """Create a new user along with default UserPreferences."""
        user = User(
            email=email.lower().strip(),
            password_hash=password_hash,
            display_name=display_name.strip(),
        )
        user.preferences = UserPreferences()
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user, attribute_names=["preferences"])
        return user
