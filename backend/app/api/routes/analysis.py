from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_db
from app.db.models.patient import Patient
from app.db.models.visit import Visit
from app.schemas.analysis import (
    ContradictionResponse,
    DiagnosisDriftResponse,
    PrognosisReportResponse,
)
from app.services.analysis_service import (
    build_prognosis_report,
    llm_contradictions,
    llm_diagnosis_drift,
)

router = APIRouter()


async def _load_visits(db: AsyncSession, patient_id: str) -> list[Visit]:
    patient = await db.scalar(select(Patient).where(Patient.id == patient_id))
    if patient is None:
        raise HTTPException(status_code=404, detail="patient not found")

    visits = (
        await db.scalars(
            select(Visit)
            .options(selectinload(Visit.embedding))
            .where(Visit.patient_id == patient_id)
            .order_by(Visit.visit_date.asc())
        )
    ).all()
    return list(visits)


@router.get("/patients/{patient_id}/diagnosis-drift", response_model=DiagnosisDriftResponse)
async def diagnosis_drift(patient_id: str, db: AsyncSession = Depends(get_db)) -> DiagnosisDriftResponse:
    visits = await _load_visits(db, patient_id)
    try:
        return await llm_diagnosis_drift(patient_id=patient_id, visits=visits)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@router.get("/patients/{patient_id}/contradictions", response_model=ContradictionResponse)
async def contradictions(patient_id: str, db: AsyncSession = Depends(get_db)) -> ContradictionResponse:
    visits = await _load_visits(db, patient_id)
    try:
        return await llm_contradictions(patient_id=patient_id, visits=visits)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))


@router.get("/patients/{patient_id}/prognosis-report", response_model=PrognosisReportResponse)
async def prognosis_report(
    patient_id: str,
    refresh: bool = Query(default=False, description="Bypass cached report and regenerate"),
    db: AsyncSession = Depends(get_db),
) -> PrognosisReportResponse:
    visits = await _load_visits(db, patient_id)
    try:
        return await build_prognosis_report(patient_id=patient_id, visits=visits, refresh=refresh)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception:
        # Keep response safe and predictable; details are logged server-side.
        raise HTTPException(status_code=502, detail="LLM analysis failed. Check GEMINI_MODEL and API key permissions.")
