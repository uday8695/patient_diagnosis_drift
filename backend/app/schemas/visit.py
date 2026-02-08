from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class DiagnosisItem(BaseModel):
    code: Optional[str] = None
    name: str


class TreatmentItem(BaseModel):
    name: str
    dose: Optional[str] = None
    route: Optional[str] = None
    frequency: Optional[str] = None
    started_at: Optional[datetime] = None
    stopped_at: Optional[datetime] = None


class VisitCreate(BaseModel):
    id: Optional[str] = None
    patient_id: str
    visit_date: datetime

    diagnoses: list[DiagnosisItem] = Field(default_factory=list)
    treatments: list[TreatmentItem] = Field(default_factory=list)
    labs: dict = Field(default_factory=dict)
    clinical_note: Optional[str] = None


class VisitRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    patient_id: str
    visit_date: datetime

    diagnoses: list[dict]
    treatments: list[dict]
    labs: dict
    clinical_note: Optional[str]

    created_at: datetime
