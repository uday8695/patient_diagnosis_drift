from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SystemStatusResponse(BaseModel):
    timestamp: datetime

    gemini_enabled: bool
    gemini_model: Optional[str] = None

    redis_enabled: bool

    embeddings_enabled: bool
    embedding_model: str

    faiss_enabled: bool
    vector_store_dir: str

    database_url: str
