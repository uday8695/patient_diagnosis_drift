from __future__ import annotations

import asyncio
from typing import Any

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import settings
from app.db.models.visit import Visit
from app.db.models.visit_embedding import VisitEmbedding
from app.services import vector_store


_embedder = None
_embedder_lock = asyncio.Lock()


async def _get_embedder():
    global _embedder
    if _embedder is not None:
        return _embedder

    async with _embedder_lock:
        if _embedder is not None:
            return _embedder
        from sentence_transformers import SentenceTransformer  # heavy import

        _embedder = SentenceTransformer(settings.embedding_model)
        return _embedder


def _as_text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, (str, int, float, bool)):
        return str(value)
    return ""


def build_visit_text(visit: Visit) -> str:
    diagnosis_names = []
    for d in (visit.diagnoses or []):
        if isinstance(d, dict):
            diagnosis_names.append(_as_text(d.get("name") or d.get("label") or d.get("code")))

    treatment_names = []
    for t in (visit.treatments or []):
        if isinstance(t, dict):
            treatment_names.append(_as_text(t.get("name") or t.get("medication") or t.get("procedure")))

    labs_bits = []
    if isinstance(visit.labs, dict):
        for k, v in list(visit.labs.items())[:50]:
            labs_bits.append(f"{k}: {_as_text(v)}")

    parts = [
        f"diagnoses: {', '.join([x for x in diagnosis_names if x])}",
        f"treatments: {', '.join([x for x in treatment_names if x])}",
        f"labs: {', '.join([x for x in labs_bits if x])}",
        f"note: {visit.clinical_note or ''}",
    ]
    return "\n".join([p for p in parts if p.strip()]).strip()


async def embed_visit_text(visit: Visit) -> np.ndarray | None:
    text = build_visit_text(visit)
    if not text:
        return None

    try:
        embedder = await _get_embedder()
        # sentence-transformers is synchronous; keep event loop responsive.
        vec = await asyncio.to_thread(embedder.encode, text, normalize_embeddings=True)
        return np.asarray(vec, dtype=np.float32).reshape(-1)
    except Exception:
        return None


async def upsert_visit_embedding(db: AsyncSession, visit: Visit, vector: np.ndarray) -> None:
    model = settings.embedding_model
    dims = int(vector.shape[0])
    payload = vector.astype(np.float32).tobytes()

    existing = await db.scalar(select(VisitEmbedding).where(VisitEmbedding.visit_id == visit.id))
    if existing is None:
        existing = VisitEmbedding(visit_id=visit.id, model=model, dims=dims, vector=payload)
        db.add(existing)
    else:
        existing.model = model
        existing.dims = dims
        existing.vector = payload

    await db.commit()

    # Best-effort RAG index write.
    try:
        vector_store.upsert(patient_id=visit.patient_id, visit_id=visit.id, vector=vector)
    except Exception:
        pass
