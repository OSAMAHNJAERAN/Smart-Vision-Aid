"""
Smart Vision Aid — Fusion Module
==================================
Merges YOLO segmentation detections with the Depth Anything depth map
to produce per-object distance estimates in metres.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import List

import numpy as np

from modules.yolo_module import DetectedObject
from modules.utils import setup_logger

logger = setup_logger(__name__)


@dataclass
class FusedObject:
    """A detected object enriched with depth / distance information."""

    class_name: str
    confidence: float
    bbox: list[int]
    mask: np.ndarray
    center: tuple[int, int]
    median_depth_raw: float   # raw depth value (model units)
    distance_meters: float    # estimated real-world distance

    def __repr__(self) -> str:
        return (
            f"FusedObject(class={self.class_name!r}, "
            f"conf={self.confidence:.2f}, "
            f"dist={self.distance_meters:.2f}m)"
        )


def fuse(
    detections: List[DetectedObject],
    depth_map: np.ndarray,
    scale_factor: float = 10.0,
    offset: float = 0.0,
    min_distance: float = 0.1,
    max_distance: float = 30.0,
) -> List[FusedObject]:
    """Fuse YOLO detections with the depth map.

    For each detection the segmentation mask is used (not the bounding box)
    to extract depth values, remove outliers, and compute the median depth.
    The raw median depth is then converted to an approximate real-world
    distance using::

        distance_m = scale_factor / (median_depth + ε) + offset

    Parameters
    ----------
    detections : list[DetectedObject]
        Objects detected by YOLO.
    depth_map : np.ndarray
        Float32 depth map, shape ``(H, W)``.
    scale_factor, offset : float
        Heuristic calibration parameters.
    min_distance, max_distance : float
        Clamp range for estimated distances (metres).

    Returns
    -------
    list[FusedObject]
        Fused objects sorted by distance (nearest first).
    """
    epsilon = 1e-6
    fused: list[FusedObject] = []

    for det in detections:
        # Extract depth pixels under the segmentation mask
        mask = det.mask  # bool (H, W)
        if mask.shape != depth_map.shape:
            logger.warning(
                "Mask shape %s != depth shape %s — skipping %s",
                mask.shape, depth_map.shape, det.class_name,
            )
            continue

        depth_pixels = depth_map[mask]

        if depth_pixels.size == 0:
            logger.warning("Empty mask for %s — skipping", det.class_name)
            continue

        # Remove outliers (below 5th / above 95th percentile)
        p5, p95 = np.percentile(depth_pixels, [5, 95])
        filtered = depth_pixels[(depth_pixels >= p5) & (depth_pixels <= p95)]

        if filtered.size == 0:
            filtered = depth_pixels  # fall back if filtering removed everything

        median_depth = float(np.median(filtered))

        # Convert to approximate real-world distance
        distance_m = scale_factor / (median_depth + epsilon) + offset
        distance_m = float(np.clip(distance_m, min_distance, max_distance))

        fused.append(
            FusedObject(
                class_name=det.class_name,
                confidence=det.confidence,
                bbox=det.bbox,
                mask=det.mask,
                center=det.center,
                median_depth_raw=median_depth,
                distance_meters=round(distance_m, 2),
            )
        )

    # Sort nearest first
    fused.sort(key=lambda f: f.distance_meters)
    logger.info("Fused %d / %d detections with depth", len(fused), len(detections))
    return fused
