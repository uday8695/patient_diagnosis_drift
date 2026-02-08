from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class DriftEvent(BaseModel):
    from_visit_id: str
    to_visit_id: str
    from_date: datetime
    to_date: datetime

    # LLM-only mode: these similarity metrics are optional/omitted.
    diagnosis_jaccard: Optional[float] = None
    embedding_cosine: Optional[float] = None

    severity: str
    summary: str


class DiagnosisDriftResponse(BaseModel):
    patient_id: str
    num_visits: int
    events: list[DriftEvent] = Field(default_factory=list)


class ContradictionItem(BaseModel):
    kind: str
    severity: str
    summary: str

    visit_ids: list[str] = Field(default_factory=list)
    evidence: dict = Field(default_factory=dict)


class ContradictionResponse(BaseModel):
    patient_id: str
    num_visits: int
    items: list[ContradictionItem] = Field(default_factory=list)


class PrognosisReportResponse(BaseModel):
    patient_id: str
    generated_at: datetime

    stability_score: float
    summary: str

    drift: DiagnosisDriftResponse
    contradictions: ContradictionResponse

    key_risks: list[str] = Field(default_factory=list)
    next_actions: list[str] = Field(default_factory=list)

    # RAG evidence (e.g., similar historical visits retrieved via FAISS)
    rag_similar_visits: list[dict] = Field(default_factory=list)

    llm_used: bool = False
