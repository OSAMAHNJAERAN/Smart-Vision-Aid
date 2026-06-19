"""
Smart Vision Aid — YOLO26 Segmentation Module
===============================================
Wraps Ultralytics YOLO26 instance-segmentation model for
multi-object detection with pixel-level masks.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import List

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from modules.utils import setup_logger

logger = setup_logger(__name__)


@dataclass
class DetectedObject:
    """One detected object from the YOLO segmentation model."""

    class_name: str
    confidence: float
    bbox: list[int]          # [x1, y1, x2, y2]
    mask: np.ndarray         # boolean mask, shape (H, W)
    center: tuple[int, int]  # (cx, cy)

    def __repr__(self) -> str:
        return (
            f"DetectedObject(class={self.class_name!r}, "
            f"conf={self.confidence:.2f}, center={self.center})"
        )


class YOLOSegmenter:
    """Loads a YOLO26 segmentation model and runs inference on images.

    Parameters
    ----------
    model_path : str
        Path or name of the Ultralytics model (e.g. ``yolo26n-seg.pt``).
        The model will be downloaded automatically on first use.
    device : str
        ``"cuda"`` or ``"cpu"``.
    conf : float
        Minimum confidence threshold.
    iou : float
        IoU threshold for NMS.
    max_det : int
        Maximum number of detections per image.
    """

    def __init__(
        self,
        model_path: str = "yolo26n-seg.pt",
        device: str = "cpu",
        conf: float = 0.35,
        iou: float = 0.50,
        max_det: int = 20,
    ) -> None:
        logger.info("Loading YOLO model: %s (device=%s)", model_path, device)
        self.model = YOLO(model_path)
        self.device = device
        self.conf = conf
        self.iou = iou
        self.max_det = max_det
        logger.info("YOLO model loaded successfully")

    def predict(self, image: np.ndarray, save_plot_path: str | None = None) -> List[DetectedObject]:
        """Run segmentation on a BGR image and return structured detections.

        Parameters
        ----------
        image : np.ndarray
            BGR image, shape ``(H, W, 3)``, dtype ``uint8``.
        save_plot_path : str, optional
            If provided, saves the native YOLO visualization plot to this path.

        Returns
        -------
        list[DetectedObject]
            Detected objects sorted by confidence (highest first).
        """
        h, w = image.shape[:2]

        results = self.model.predict(
            source=image,
            device=self.device,
            conf=self.conf,
            iou=self.iou,
            max_det=self.max_det,
            verbose=False,
        )

        if save_plot_path and results:
            import cv2
            cv2.imwrite(save_plot_path, results[0].plot())

        detections: list[DetectedObject] = []

        for result in results:
            # Skip if no detections
            if result.boxes is None or result.masks is None:
                continue

            boxes = result.boxes
            masks = result.masks

            for i in range(len(boxes)):
                # ── Class & confidence ────────────────────────────
                cls_id = int(boxes.cls[i].item())
                class_name = result.names[cls_id]
                confidence = float(boxes.conf[i].item())

                # ── Bounding box (xyxy, integer) ──────────────────
                x1, y1, x2, y2 = boxes.xyxy[i].tolist()
                bbox = [int(x1), int(y1), int(x2), int(y2)]

                # ── Segmentation mask ─────────────────────────────
                # masks.data is (N, mask_h, mask_w) float tensor
                mask_tensor = masks.data[i]  # (mask_h, mask_w)
                mask_np = mask_tensor.cpu().numpy()
                # Resize mask to original image dimensions
                mask_resized = cv2.resize(
                    mask_np, (w, h), interpolation=cv2.INTER_NEAREST
                )
                mask_bool = mask_resized > 0.5

                # ── Center point ──────────────────────────────────
                cx = (bbox[0] + bbox[2]) // 2
                cy = (bbox[1] + bbox[3]) // 2

                detections.append(
                    DetectedObject(
                        class_name=class_name,
                        confidence=confidence,
                        bbox=bbox,
                        mask=mask_bool,
                        center=(cx, cy),
                    )
                )

        # Sort by confidence descending
        detections.sort(key=lambda d: d.confidence, reverse=True)
        logger.info("YOLO detected %d objects", len(detections))
        return detections
