"""
Smart Vision Aid — Scene Builder
==================================
Constructs a structured JSON representation of the scene
from fused detections, positions, and danger assessments.
"""

from __future__ import annotations

from typing import Dict, List, Tuple

from modules.fusion_module import FusedObject
from modules.danger_engine import DangerAssessment
from modules.utils import setup_logger

logger = setup_logger(__name__)


def estimate_position(
    center: Tuple[int, int],
    image_shape: Tuple[int, int],
) -> Dict[str, str]:
    """Estimate the spatial position of an object from its centre pixel.

    Parameters
    ----------
    center : (cx, cy)
        Object centre in pixel coordinates.
    image_shape : (H, W)
        Image dimensions.

    Returns
    -------
    dict
        ``{"horizontal_position": ..., "vertical_position": ...}``
    """
    h, w = image_shape
    cx, cy = center

    # ── Horizontal (5 bands) ──────────────────────────────────────────
    x_ratio = cx / w
    if x_ratio < 0.20:
        h_pos = "left"
    elif x_ratio < 0.40:
        h_pos = "center-left"
    elif x_ratio < 0.60:
        h_pos = "center"
    elif x_ratio < 0.80:
        h_pos = "center-right"
    else:
        h_pos = "right"

    # ── Vertical (3 bands) ────────────────────────────────────────────
    y_ratio = cy / h
    if y_ratio < 0.33:
        v_pos = "top"
    elif y_ratio < 0.66:
        v_pos = "middle"
    else:
        v_pos = "bottom"

    return {"horizontal_position": h_pos, "vertical_position": v_pos}


def build_scene(
    fused_objects: List[FusedObject],
    image_shape: Tuple[int, int],
    dangers: List[DangerAssessment],
    positions: List[Dict[str, str]],
) -> dict:
    """Build the full scene-understanding JSON.

    Parameters
    ----------
    fused_objects : list[FusedObject]
    image_shape : (H, W)
    dangers : list[DangerAssessment]
        Parallel to *fused_objects*.
    positions : list[dict]
        Parallel to *fused_objects*, each from :func:`estimate_position`.

    Returns
    -------
    dict
        Scene JSON ready to send to the LLM.
    """
    objects_list: list[dict] = []
    has_high_danger_center = False

    for obj, danger, pos in zip(fused_objects, dangers, positions):
        entry = {
            "name": obj.class_name,
            "distance_meters": obj.distance_meters,
            "horizontal_position": pos["horizontal_position"],
            "vertical_position": pos["vertical_position"],
            "danger_score": danger.score,
            "danger_label": danger.label,
            "confidence": round(obj.confidence, 2),
        }
        objects_list.append(entry)

        # Track whether the path is blocked
        if danger.label == "high" and pos["horizontal_position"] in {
            "center", "center-left", "center-right"
        }:
            has_high_danger_center = True

    # Overall danger = worst label
    if any(d.label == "high" for d in dangers):
        overall = "high"
    elif any(d.label == "medium" for d in dangers):
        overall = "medium"
    else:
        overall = "low"

    scene = {
        "scene_summary": {
            "total_objects": len(objects_list),
            "path_clear": not has_high_danger_center,
            "overall_danger": overall,
        },
        "objects": objects_list,
    }

    logger.info(
        "Scene built — %d objects, overall danger=%s, path_clear=%s",
        len(objects_list), overall, not has_high_danger_center,
    )
    return scene
