"""Provider-independent storage backend protocol."""

from typing import Protocol


class StorageBackend(Protocol):
    """Interface for storing audio recordings and attachments."""

    async def save(self, key: str, data: bytes, content_type: str) -> str:
        """Persist bytes under the given key and return the stored key."""
        ...

    async def read(self, key: str) -> bytes:
        """Read bytes for the given key."""
        ...

    async def delete(self, key: str) -> None:
        """Delete the stored object if it exists."""
        ...
