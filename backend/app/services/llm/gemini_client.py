from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import httpx

from app.core.settings import settings


@dataclass(frozen=True)
class GeminiResult:
    text: str
    model: str


class GeminiClient:
    def __init__(self, api_key: str, model: str) -> None:
        self._api_key = api_key
        self._model = model

    def _model_name(self) -> str:
        # Accept either "gemini-..." or "models/gemini-..."
        m = (self._model or "").strip()
        if m.startswith("models/"):
            return m[len("models/") :]
        return m

    async def _list_models(self, timeout_s: float = 20.0) -> list[str]:
        url = "https://generativelanguage.googleapis.com/v1beta/models"
        params = {"key": self._api_key}
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        out: list[str] = []
        for m in (data.get("models") or []):
            if isinstance(m, dict) and m.get("name"):
                out.append(str(m["name"]))
        return out

    async def _resolve_model(self) -> str:
        configured = self._model_name()
        if configured:
            return configured

        # If model is empty, pick a reasonable default.
        # (We still attempt discovery below if the call fails.)
        return "gemini-1.5-flash"

    async def _pick_fallback_model(self) -> Optional[str]:
        try:
            names = await self._list_models()
        except Exception:
            return None

        # Normalize to names without "models/" prefix.
        normalized = []
        for n in names:
            n = n.strip()
            if n.startswith("models/"):
                n = n[len("models/") :]
            if n:
                normalized.append(n)

        configured = self._model_name()
        if configured and configured in normalized:
            return configured

        preferred = [
            # Prefer stable "latest"/flash variants first.
            "gemini-2.5-flash",
            "gemini-2.5-flash-lite",
            "gemini-flash-latest",
            "gemini-flash-lite-latest",
            "gemini-2.0-flash",
            "gemini-2.0-flash-lite",
            "gemini-1.5-flash-latest",
            "gemini-1.5-flash",
            "gemini-1.5-pro-latest",
            "gemini-1.5-pro",
        ]
        for p in preferred:
            if p in normalized:
                return p

        # Last resort: any Gemini model returned by the API.
        for n in normalized:
            if n.startswith("gemini-"):
                return n

        return None

    async def generate_text(self, prompt: str, timeout_s: float = 30.0, *, json_mode: bool = False) -> GeminiResult:
        model = await self._resolve_model()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        params = {"key": self._api_key}
        body = {
            "contents": [
                {
                    "parts": [
                        {
                            "text": prompt,
                        }
                    ]
                }
            ],
        }

        if json_mode:
            body["generationConfig"] = {
                # Best-effort: Gemini will try to return valid JSON.
                "response_mime_type": "application/json",
            }

        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(url, params=params, json=body)
            if resp.status_code == 404:
                # Model not found/available for this API key; discover and retry.
                fallback = await self._pick_fallback_model()
                if fallback and fallback != model:
                    self._model = fallback
                    url2 = f"https://generativelanguage.googleapis.com/v1beta/models/{fallback}:generateContent"
                    resp = await client.post(url2, params=params, json=body)

            try:
                resp.raise_for_status()
            except httpx.HTTPStatusError as e:
                # Sanitize: never leak request URL (it contains the API key).
                status = e.response.status_code if e.response is not None else "unknown"
                text = ""
                try:
                    text = (e.response.text or "").strip()
                except Exception:
                    text = ""
                detail = f"Gemini API request failed with status {status}."
                if text:
                    detail = detail + f" Response: {text[:500]}"
                raise RuntimeError(detail) from None

            data = resp.json()

        text_parts: list[str] = []
        for candidate in data.get("candidates", []) or []:
            content = candidate.get("content") or {}
            for part in (content.get("parts") or []):
                if isinstance(part, dict) and part.get("text"):
                    text_parts.append(str(part["text"]))

        return GeminiResult(text="\n".join(text_parts).strip(), model=self._model)


def get_gemini_client() -> GeminiClient | None:
    if not settings.gemini_api_key:
        return None
    return GeminiClient(api_key=settings.gemini_api_key, model=settings.gemini_model)
