"""
Smart Vision Aid — Danger Assessment Engine
=============================================
Scores each detected object's danger level based on distance,
object class, and spatial position.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict

from modules.utils import setup_logger

logger = setup_logger(__name__)


@dataclass
class DangerAssessment:
    """Result of a danger evaluation for one object."""

    score: float   # 0.0 – 1.0
    label: str     # "low" | "medium" | "high"


# ── Risk tiers ────────────────────────────────────────────────────────
HIGH_RISK_CLASSES: set[str] = {
    "car", "truck", "bus", "motorcycle", "bicycle",
    "train", "airplane", "boat",
}

MEDIUM_RISK_CLASSES: set[str] = {
    "chair", "couch", "bench", "suitcase", "fire hydrant",
    "potted plant", "dining table", "bed", "toilet",
    "refrigerator", "oven", "sink", "dog", "horse", "cow",
    "stop sign", "parking meter",
}

# Everything else is implicitly LOW risk.


class DangerEngine:
    """Assess the danger an object poses to a blind pedestrian.

    Scoring formula
    ---------------
    1. **Distance score** — closer objects are more dangerous::

           base = 1.0 − clamp(distance / reference, 0, 1)

    2. **Class multiplier** — high-risk=1.5, medium=1.2, low=1.0
    3. **Position bonus** — +0.15 if the object is in the centre band
    4. Final score clamped to ``[0, 1]``.

    Labels: ``≥ 0.7 → high``, ``≥ 0.4 → medium``, ``< 0.4 → low``.
    """

    def __init__(self, reference_distance: float = 5.0) -> None:
        self.reference_distance = reference_distance

    def assess(
        self,
        class_name: str,
        distance_meters: float,
        horizontal_position: str,
    ) -> DangerAssessment:
        """Compute the danger score for a single object."""

        # 1. Distance score (inverse-linear)
        base = 1.0 - min(distance_meters / self.reference_distance, 1.0)

        # 2. Class multiplier
        if class_name in HIGH_RISK_CLASSES:
            multiplier = 1.5
        elif class_name in MEDIUM_RISK_CLASSES:
            multiplier = 1.2
        else:
            multiplier = 1.0

        # 3. Position bonus (center is more dangerous)
        position_bonus = 0.15 if horizontal_position in {
            "center", "center-left", "center-right"
        } else 0.0

        # Final score
        score = min(base * multiplier + position_bonus, 1.0)
        score = max(score, 0.0)
        score = round(score, 2)

        # Label
        if score >= 0.70:
            label = "high"
        elif score >= 0.40:
            label = "medium"
        else:
            label = "low"

        return DangerAssessment(score=score, label=label)
