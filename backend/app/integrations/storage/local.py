"""Local filesystem storage backend for development."""

from pathlib import Path


class LocalStorageBackend:
    """Stores uploaded audio and attachments on local disk."""

    def __init__(self, base_path: str) -> None:
        self.base_path = Path(base_path).resolve()
        self.base_path.mkdir(parents=True, exist_ok=True)

    def _resolve_safe_path(self, key: str) -> Path:
        target = (self.base_path / key).resolve()
        if target != self.base_path and self.base_path not in target.parents:
            raise ValueError("Invalid storage key.")
        return target

    async def save(self, key: str, data: bytes, content_type: str) -> str:
        target = self._resolve_safe_path(key)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        return key

    async def read(self, key: str) -> bytes:
        target = self._resolve_safe_path(key)
        if not target.is_file():
            raise FileNotFoundError(key)
        return target.read_bytes()

    async def delete(self, key: str) -> None:
        target = self._resolve_safe_path(key)
        if target.is_file():
            target.unlink()
