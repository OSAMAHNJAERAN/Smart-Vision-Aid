"""
Smart Vision Aid — LLM Navigation Module
==========================================
Sends structured scene JSON to the Groq API (OpenAI-compatible)
and returns short, natural navigation guidance for blind users.
"""

from __future__ import annotations

import asyncio
import json
from typing import Optional

import openai

from modules.utils import setup_logger

logger = setup_logger(__name__)

# ── System prompt ─────────────────────────────────────────────────────
SYSTEM_PROMPT = """You are an AI navigation assistant for blind people.

Your task is to describe only important nearby obstacles and navigation information.

Prioritize:
- dangerous nearby objects
- obstacles directly ahead
- movement guidance

Keep responses:
- short (2-4 sentences maximum)
- natural
- practical
- human-friendly

Do not mention unnecessary or distant objects.
Focus on safe navigation.
Use approximate distances when helpful (e.g. "about 1 metre ahead").
Always end with a clear directional suggestion if there is danger."""


class LLMNavigator:
    """Generates natural-language navigation guidance via Groq.

    Uses the ``openai`` SDK pointed at Groq's OpenAI-compatible endpoint.

    Parameters
    ----------
    api_key : str
        Groq API key.
    base_url : str
        Groq API base URL.
    model : str
        Model name, e.g. ``"llama-3.3-70b-versatile"``.
    max_tokens : int
        Maximum response length.
    temperature : float
        Sampling temperature.
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.groq.com/openai/v1",
        model: str = "llama-3.3-70b-versatile",
        max_tokens: int = 300,
        temperature: float = 0.4,
    ) -> None:
        if not api_key:
            logger.warning("No Groq API key provided — LLM guidance will be skipped")
        self.api_key = api_key
        self.base_url = base_url
        self.model = model
        self.max_tokens = max_tokens
        self.temperature = temperature

        # Sync client (used by CLI)
        self._sync_client: Optional[openai.OpenAI] = None
        # Async client (used by FastAPI)
        self._async_client: Optional[openai.AsyncOpenAI] = None

    # ── Lazy client init ──────────────────────────────────────────────

    def _get_sync_client(self) -> openai.OpenAI:
        if self._sync_client is None:
            self._sync_client = openai.OpenAI(
                api_key=self.api_key,
                base_url=self.base_url,
            )
        return self._sync_client

    def _get_async_client(self) -> openai.AsyncOpenAI:
        if self._async_client is None:
            self._async_client = openai.AsyncOpenAI(
                api_key=self.api_key,
                base_url=self.base_url,
            )
        return self._async_client

    # ── Public API ────────────────────────────────────────────────────

    def generate_guidance(self, scene_json: dict) -> str:
        """Synchronous call — suited for CLI usage.

        Parameters
        ----------
        scene_json : dict
            The structured scene JSON produced by :mod:`scene_builder`.

        Returns
        -------
        str
            Natural-language navigation guidance.
        """
        if not self.api_key:
            return self._fallback_guidance(scene_json)

        user_message = (
            "Here is the current scene analysis:\n\n"
            + json.dumps(scene_json, indent=2)
            + "\n\nProvide short navigation guidance for the blind user."
        )

        try:
            client = self._get_sync_client()
            response = client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message},
                ],
                max_tokens=self.max_tokens,
                temperature=self.temperature,
            )
            guidance = response.choices[0].message.content.strip()
            logger.info("LLM guidance generated (%d chars)", len(guidance))
            return guidance
        except Exception as exc:
            logger.error("Groq API error: %s", exc)
            return self._fallback_guidance(scene_json)

    async def generate_guidance_async(self, scene_json: dict) -> str:
        """Asynchronous call — suited for FastAPI / async pipelines."""
        if not self.api_key:
            return self._fallback_guidance(scene_json)

        user_message = (
            "Here is the current scene analysis:\n\n"
            + json.dumps(scene_json, indent=2)
            + "\n\nProvide short navigation guidance for the blind user."
        )

        try:
            client = self._get_async_client()
            response = await client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_message},
                ],
                max_tokens=self.max_tokens,
                temperature=self.temperature,
            )
            guidance = response.choices[0].message.content.strip()
            logger.info("LLM guidance generated (%d chars)", len(guidance))
            return guidance
        except Exception as exc:
            logger.error("Groq API error: %s", exc)
            return self._fallback_guidance(scene_json)

    # ── Fallback (no API key or API failure) ──────────────────────────

    @staticmethod
    def _fallback_guidance(scene_json: dict) -> str:
        """Generate basic rule-based guidance when the LLM is unavailable."""
        objects = scene_json.get("objects", [])
        summary = scene_json.get("scene_summary", {})

        if not objects:
            return "The path ahead appears clear. Proceed with caution."

        # Find the most dangerous nearby object
        high_danger = [o for o in objects if o.get("danger_label") == "high"]
        if high_danger:
            obj = high_danger[0]
            return (
                f"Warning: {obj['name']} detected approximately "
                f"{obj['distance_meters']} metres ahead "
                f"({obj['horizontal_position']}). "
                "Please proceed carefully or adjust your direction."
            )

        if not summary.get("path_clear", True):
            return "The path ahead is partially obstructed. Move carefully."

        return "No immediate danger detected. The path is mostly clear."
