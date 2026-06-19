"""
Smart Vision Aid — Visualization Module
=========================================
Draws annotated overlays on images: segmentation masks, bounding boxes,
labels with distance / danger info, and a colour-coded depth map.
"""

from __future__ import annotations

import os
from typing import Dict, List, Tuple

import cv2
import numpy as np

from modules.fusion_module import FusedObject
from modules.danger_engine import DangerAssessment
from modules.utils import ensure_dir, setup_logger

logger = setup_logger(__name__)

# ── Colour palette (BGR) ─────────────────────────────────────────────
_DANGER_COLORS: dict[str, tuple[int, int, int]] = {
    "high":   (0, 0, 220),     # red
    "medium": (0, 165, 255),   # orange
    "low":    (0, 200, 0),     # green
}

_MASK_ALPHA = 0.35  # transparency for mask overlay


def draw_results(
    image: np.ndarray,
    fused_objects: List[FusedObject],
    dangers: List[DangerAssessment],
    positions: List[Dict[str, str]],
) -> np.ndarray:
    """Draw all detections onto a copy of *image*.

    Returns the annotated image (BGR, uint8).
    """
    canvas = image.copy()

    for obj, danger, pos in zip(fused_objects, dangers, positions):
        color = _DANGER_COLORS.get(danger.label, (200, 200, 200))

        # ── Semi-transparent mask overlay ─────────────────────────────
        mask_overlay = canvas.copy()
        mask_overlay[obj.mask] = color
        cv2.addWeighted(mask_overlay, _MASK_ALPHA, canvas, 1 - _MASK_ALPHA, 0, canvas)

        # ── Bounding box ──────────────────────────────────────────────
        x1, y1, x2, y2 = obj.bbox
        cv2.rectangle(canvas, (x1, y1), (x2, y2), color, 2)

        # ── Label background ──────────────────────────────────────────
        label = (
            f"{obj.class_name} {obj.confidence:.0%} | "
            f"{obj.distance_meters:.1f}m | "
            f"{danger.label.upper()}"
        )
        (tw, th), baseline = cv2.getTextSize(
            label, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 1
        )
        # Draw filled rectangle behind text
        cv2.rectangle(
            canvas,
            (x1, y1 - th - baseline - 6),
            (x1 + tw + 4, y1),
            color,
            cv2.FILLED,
        )
        cv2.putText(
            canvas,
            label,
            (x1 + 2, y1 - baseline - 3),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            1,
            cv2.LINE_AA,
        )

        # ── Position label (small, below box) ─────────────────────────
        pos_label = f"{pos['horizontal_position']} / {pos['vertical_position']}"
        cv2.putText(
            canvas,
            pos_label,
            (x1 + 2, y2 + 16),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.42,
            color,
            1,
            cv2.LINE_AA,
        )

    return canvas


def colorize_depth(depth_normalized: np.ndarray) -> np.ndarray:
    """Apply a colour-map to a normalized (0-255) depth image."""
    return cv2.applyColorMap(depth_normalized, cv2.COLORMAP_INFERNO)


def save_outputs(
    original: np.ndarray,
    annotated: np.ndarray,
    depth_normalized: np.ndarray,
    output_dir: str,
    prefix: str = "result",
) -> Dict[str, str]:
    """Save the three output images and return their paths.

    Saves:
    - ``{prefix}_original.jpg``
    - ``{prefix}_annotated.jpg``
    - ``{prefix}_depth.jpg``
    """
    ensure_dir(output_dir)

    paths: dict[str, str] = {}

    name_orig = f"{prefix}_original.jpg"
    path_orig = os.path.join(output_dir, name_orig)
    cv2.imwrite(path_orig, original)
    paths["original"] = path_orig

    name_ann = f"{prefix}_annotated.jpg"
    path_ann = os.path.join(output_dir, name_ann)
    cv2.imwrite(path_ann, annotated)
    paths["annotated"] = path_ann

    name_depth = f"{prefix}_depth.jpg"
    path_depth = os.path.join(output_dir, name_depth)
    depth_color = colorize_depth(depth_normalized)
    cv2.imwrite(path_depth, depth_color)
    paths["depth"] = path_depth

    logger.info("Saved outputs to %s/", output_dir)
    return paths
