from __future__ import annotations

from datetime import datetime, timezone
import json
from typing import Any

from app.core.settings import settings
from app.db.models.visit import Visit
from app.schemas.analysis import (
    ContradictionResponse,
    DiagnosisDriftResponse,
    PrognosisReportResponse,
)
from app.services.llm.gemini_client import get_gemini_client
from app.services.memory import get_memory_store


def _safe_iso(dt: Any) -> str:
    try:
        return dt.isoformat()
    except Exception:
        return str(dt)


def _visit_payload(v: Visit) -> dict:
    return {
        "visit_id": v.id,
        "visit_date": _safe_iso(v.visit_date),
        "diagnoses": v.diagnoses if isinstance(v.diagnoses, list) else [],
        "treatments": v.treatments if isinstance(v.treatments, list) else [],
        "labs": v.labs if isinstance(v.labs, dict) else {},
        "clinical_note": v.clinical_note or "",
    }


def _extract_json(text: str) -> str:
    if not text:
        raise ValueError("empty LLM response")
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("LLM response did not contain a JSON object")
    return text[start : end + 1]


async def _llm_build_report(patient_id: str, visits: list[Visit]) -> PrognosisReportResponse:
    client = get_gemini_client()
    if client is None:
        raise RuntimeError("GEMINI_API_KEY is not configured; LLM-only analysis is unavailable")

    visit_rows = [_visit_payload(v) for v in visits]
    now = datetime.now(timezone.utc)

    prompt = (
        "You are an expert clinical longitudinal analysis assistant. "
        "Detect diagnosis drift, contradictions (including outcome reversals), and generate a prognosis stability report.\n\n"
        "Return ONLY valid JSON (no markdown, no extra text).\n\n"
        "Constraints:\n"
        "- Use only the provided visit history; do not invent facts.\n"
        "- severity must be one of: low, medium, high.\n"
        "- stability_score must be in [0.0, 1.0].\n"
        "- Do NOT compute similarity metrics; set diagnosis_jaccard and embedding_cosine to null if included.\n\n"
        "Required JSON shape (fill with your analysis):\n"
        "{\n"
        '  "stability_score": 0.0,\n'
        '  "summary": "...",\n'
        '  "key_risks": ["..."],\n'
        '  "next_actions": ["..."],\n'
        '  "drift": {"patient_id": "' + patient_id + '", "num_visits": ' + str(len(visits)) + ', "events": [\n'
        '    {"from_visit_id":"...","to_visit_id":"...","from_date":"...","to_date":"...","severity":"medium","summary":"...","diagnosis_jaccard":null,"embedding_cosine":null}\n'
        "  ]},\n"
        '  "contradictions": {"patient_id": "' + patient_id + '", "num_visits": ' + str(len(visits)) + ', "items": [\n'
        '    {"kind":"treatment_vs_outcome","severity":"medium","summary":"...","visit_ids":["..."],"evidence":{}}\n'
        "  ]}\n"
        "}\n\n"
        "Visit history JSON:\n"
        + json.dumps({"patient_id": patient_id, "visits": visit_rows}, ensure_ascii=False)
    )

    result = await client.generate_text(prompt, timeout_s=45.0, json_mode=True)
    data = json.loads(_extract_json(result.text))

    payload = {
        "patient_id": patient_id,
        "generated_at": now,
        "stability_score": data.get("stability_score"),
        "summary": data.get("summary") or "",
        "drift": data.get("drift") or {"patient_id": patient_id, "num_visits": len(visits), "events": []},
        "contradictions": data.get("contradictions")
        or {"patient_id": patient_id, "num_visits": len(visits), "items": []},
        "key_risks": data.get("key_risks") or [],
        "next_actions": data.get("next_actions") or [],
        "rag_similar_visits": [],
        "llm_used": True,
    }
    return PrognosisReportResponse.model_validate(payload)


async def build_prognosis_report(patient_id: str, visits: list[Visit], refresh: bool = False) -> PrognosisReportResponse:
    memory = await get_memory_store()
    cache_key = f"prognosis:{patient_id}"

    cached = await memory.get_json(cache_key)
    if cached and not refresh:
        try:
            return PrognosisReportResponse.model_validate(cached)
        except Exception:
            pass

    if not visits:
        report = PrognosisReportResponse(
            patient_id=patient_id,
            generated_at=datetime.now(timezone.utc),
            stability_score=0.0,
            summary="No visits available to analyze.",
            drift=DiagnosisDriftResponse(patient_id=patient_id, num_visits=0, events=[]),
            contradictions=ContradictionResponse(patient_id=patient_id, num_visits=0, items=[]),
            key_risks=[],
            next_actions=[],
            rag_similar_visits=[],
            llm_used=False,
        )
        return report

    report = await _llm_build_report(patient_id=patient_id, visits=visits)
    await memory.set_json(cache_key, report.model_dump(mode="json"), ttl_seconds=int(settings.report_cache_ttl_seconds))
    return report


async def llm_diagnosis_drift(patient_id: str, visits: list[Visit]) -> DiagnosisDriftResponse:
    report = await build_prognosis_report(patient_id=patient_id, visits=visits, refresh=False)
    return report.drift


async def llm_contradictions(patient_id: str, visits: list[Visit]) -> ContradictionResponse:
    report = await build_prognosis_report(patient_id=patient_id, visits=visits, refresh=False)
    return report.contradictions
