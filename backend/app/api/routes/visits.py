from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_db
from app.db.models.patient import Patient
from app.db.models.visit import Visit
from app.schemas.visit import VisitCreate, VisitRead
from app.services.embedding_service import embed_visit_text, upsert_visit_embedding
from app.utils.ids import new_id

router = APIRouter()


@router.post("/", response_model=VisitRead)
async def ingest_visit(payload: VisitCreate, db: AsyncSession = Depends(get_db)) -> VisitRead:
    patient_id = payload.patient_id
    patient = await db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        patient = Patient(id=patient_id)
        db.add(patient)
        await db.flush()

    visit_id = payload.id or new_id("vis")
    existing = await db.scalar(select(Visit).where(Visit.id == visit_id))
    if existing is not None:
        raise HTTPException(status_code=409, detail="visit already exists")

    visit = Visit(
        id=visit_id,
        patient_id=patient_id,
        visit_date=payload.visit_date,
        diagnoses=[d.model_dump() for d in payload.diagnoses],
        treatments=[t.model_dump() for t in payload.treatments],
        labs=payload.labs,
        clinical_note=payload.clinical_note,
    )
    db.add(visit)
    await db.commit()
    await db.refresh(visit)

    # Embedding is non-critical; compute best-effort.
    vector = await embed_visit_text(visit)
    if vector is not None:
        await upsert_visit_embedding(db=db, visit=visit, vector=vector)

    return VisitRead.model_validate(visit)


@router.get("/{visit_id}", response_model=VisitRead)
async def get_visit(visit_id: str, db: AsyncSession = Depends(get_db)) -> VisitRead:
    visit = await db.scalar(select(Visit).where(Visit.id == visit_id))
    if visit is None:
        raise HTTPException(status_code=404, detail="visit not found")
    return VisitRead.model_validate(visit)


@router.get("/by-patient/{patient_id}", response_model=list[VisitRead])
async def list_visits(patient_id: str, db: AsyncSession = Depends(get_db)) -> list[VisitRead]:
    visits = (await db.scalars(select(Visit).where(Visit.patient_id == patient_id).order_by(Visit.visit_date.asc()))).all()
    return [VisitRead.model_validate(v) for v in visits]
