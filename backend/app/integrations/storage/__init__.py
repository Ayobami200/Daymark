"""Storage backend factory."""

from app.core.config import get_settings
from app.integrations.storage.base import StorageBackend
from app.integrations.storage.local import LocalStorageBackend


def get_storage_backend() -> StorageBackend:
    """Return configured storage backend (local by default, S3-ready)."""
    settings = get_settings()
    if settings.STORAGE_BACKEND == "local":
        return LocalStorageBackend(settings.LOCAL_STORAGE_PATH)
    raise ValueError(f"Unsupported storage backend: {settings.STORAGE_BACKEND}")
