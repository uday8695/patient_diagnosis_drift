from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.db.models.patient import Patient
from app.schemas.patient import PatientCreate, PatientRead
from app.utils.ids import new_id

router = APIRouter()


@router.post("/", response_model=PatientRead)
async def create_patient(payload: PatientCreate, db: AsyncSession = Depends(get_db)) -> PatientRead:
    patient_id = payload.id or new_id("pat")

    existing = await db.scalar(select(Patient).where(Patient.id == patient_id))
    if existing is not None:
        raise HTTPException(status_code=409, detail="patient already exists")

    patient = Patient(id=patient_id)
    db.add(patient)
    await db.commit()
    await db.refresh(patient)
    return PatientRead.model_validate(patient)


@router.get("/{patient_id}", response_model=PatientRead)
async def get_patient(patient_id: str, db: AsyncSession = Depends(get_db)) -> PatientRead:
    patient = await db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        raise HTTPException(status_code=404, detail="patient not found")
    return PatientRead.model_validate(patient)
