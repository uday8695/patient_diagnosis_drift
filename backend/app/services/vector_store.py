from __future__ import annotations

import json
import os
from dataclasses import dataclass

import numpy as np

from app.core.settings import settings


@dataclass(frozen=True)
class VectorStorePaths:
    index_path: str
    meta_path: str


def _paths_for_patient(patient_id: str) -> VectorStorePaths:
    base = os.path.abspath(settings.vector_store_dir)
    os.makedirs(base, exist_ok=True)
    safe_id = patient_id.replace("/", "_").replace("\\", "_")
    return VectorStorePaths(
        index_path=os.path.join(base, f"{safe_id}.faiss"),
        meta_path=os.path.join(base, f"{safe_id}.meta.json"),
    )


def _load_meta(meta_path: str) -> dict:
    if not os.path.exists(meta_path):
        return {"visit_ids": []}
    with open(meta_path, "r", encoding="utf-8") as f:
        return json.load(f)


def _save_meta(meta_path: str, meta: dict) -> None:
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f)


def upsert(patient_id: str, visit_id: str, vector: np.ndarray) -> None:
    """Best-effort FAISS persistence for RAG.

    This is an MVP implementation (single-writer expectation).
    """

    try:
        import faiss  # type: ignore
    except Exception:
        return

    vector = vector.astype(np.float32)
    if vector.ndim != 1:
        vector = vector.reshape(-1)

    # Normalize for cosine similarity via inner product.
    norm = np.linalg.norm(vector)
    if norm > 0:
        vector = vector / norm

    paths = _paths_for_patient(patient_id)
    meta = _load_meta(paths.meta_path)
    visit_ids: list[str] = list(meta.get("visit_ids") or [])

    if os.path.exists(paths.index_path):
        index = faiss.read_index(paths.index_path)
        dims = index.d
    else:
        dims = int(vector.shape[0])
        index = faiss.IndexFlatIP(dims)

    if int(vector.shape[0]) != int(dims):
        return

    # For MVP, we append (no true update). Consumers can de-dupe by latest occurrence.
    index.add(vector.reshape(1, -1))
    visit_ids.append(visit_id)

    faiss.write_index(index, paths.index_path)
    _save_meta(paths.meta_path, {"visit_ids": visit_ids})


def is_available() -> bool:
    try:
        import faiss  # type: ignore  # noqa: F401

        return True
    except Exception:
        return False


def search(patient_id: str, query_vector: np.ndarray, top_k: int = 5) -> list[tuple[str, float]]:
    """Return [(visit_id, score)] using cosine similarity (inner product on normalized vectors)."""

    if top_k <= 0:
        return []

    try:
        import faiss  # type: ignore
    except Exception:
        return []

    paths = _paths_for_patient(patient_id)
    if not os.path.exists(paths.index_path) or not os.path.exists(paths.meta_path):
        return []

    meta = _load_meta(paths.meta_path)
    visit_ids: list[str] = list(meta.get("visit_ids") or [])
    if not visit_ids:
        return []

    index = faiss.read_index(paths.index_path)

    q = np.asarray(query_vector, dtype=np.float32).reshape(-1)
    if q.shape[0] != index.d:
        return []

    # Normalize query for cosine similarity.
    norm = np.linalg.norm(q)
    if norm > 0:
        q = q / norm

    scores, idxs = index.search(q.reshape(1, -1), min(int(top_k), len(visit_ids)))
    out: list[tuple[str, float]] = []
    for score, i in zip(scores[0].tolist(), idxs[0].tolist()):
        if i < 0 or i >= len(visit_ids):
            continue
        out.append((visit_ids[i], float(score)))
    return out
