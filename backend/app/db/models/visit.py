from __future__ import annotations

from datetime import datetime
from typing import TYPE_CHECKING
from typing import Optional
from sqlalchemy import String, DateTime, ForeignKey, JSON, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.db.models.patient import Patient
    from app.db.models.visit_embedding import VisitEmbedding


class Visit(Base):
    __tablename__ = "visits"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    patient_id: Mapped[str] = mapped_column(String(64), ForeignKey("patients.id", ondelete="CASCADE"), index=True)

    visit_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)

    # Flexible payloads for MVP
    diagnoses: Mapped[list[dict]] = mapped_column(JSON, default=list)
    treatments: Mapped[list[dict]] = mapped_column(JSON, default=list)
    labs: Mapped[dict] = mapped_column(JSON, default=dict)
    clinical_note: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)

    patient: Mapped["Patient"] = relationship(back_populates="visits")
    embedding: Mapped["VisitEmbedding"] = relationship(back_populates="visit", cascade="all, delete-orphan", uselist=False)


Index("ix_visits_patient_date", Visit.patient_id, Visit.visit_date)
