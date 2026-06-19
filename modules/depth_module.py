"""
Smart Vision Aid — Depth Anything V2 Module
=============================================
Monocular depth estimation using the Depth Anything V2 model
from Hugging Face ``transformers``.
"""

from __future__ import annotations

from dataclasses import dataclass

import cv2
import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

from modules.utils import setup_logger

logger = setup_logger(__name__)


@dataclass
class DepthResult:
    """Output of the depth estimation pipeline."""

    depth_map: np.ndarray        # float32, shape (H, W), relative depth
    depth_normalized: np.ndarray  # uint8, shape (H, W), 0-255 for visualization


class DepthEstimator:
    """Wraps Depth Anything V2 for single-image depth estimation.

    Parameters
    ----------
    model_id : str
        Hugging Face model identifier, e.g.
        ``"depth-anything/Depth-Anything-V2-Small-hf"``.
    device : str
        ``"cuda"`` or ``"cpu"``.
    """

    def __init__(
        self,
        model_id: str = "depth-anything/Depth-Anything-V2-Small-hf",
        device: str = "cpu",
    ) -> None:
        logger.info("Loading Depth Anything model: %s (device=%s)", model_id, device)
        self.device = torch.device(device)
        self.processor = AutoImageProcessor.from_pretrained(model_id)
        self.model = AutoModelForDepthEstimation.from_pretrained(model_id)
        self.model.to(self.device)
        self.model.eval()
        logger.info("Depth Anything model loaded successfully")

    @torch.no_grad()
    def estimate(self, image_bgr: np.ndarray) -> DepthResult:
        """Estimate depth for a BGR image.

        Parameters
        ----------
        image_bgr : np.ndarray
            BGR image, shape ``(H, W, 3)``, dtype ``uint8``.

        Returns
        -------
        DepthResult
            Contains the raw depth map and a visualization-ready
            normalised version, both at the **original** image resolution.
        """
        h, w = image_bgr.shape[:2]

        # Convert BGR → RGB PIL Image for the processor
        rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        pil_image = Image.fromarray(rgb)

        # Pre-process
        inputs = self.processor(images=pil_image, return_tensors="pt")
        inputs = {k: v.to(self.device) for k, v in inputs.items()}

        # Inference
        outputs = self.model(**inputs)
        predicted_depth = outputs.predicted_depth  # (1, dep_h, dep_w)

        # Interpolate to original image size
        depth_tensor = torch.nn.functional.interpolate(
            predicted_depth.unsqueeze(1),      # (1, 1, dep_h, dep_w)
            size=(h, w),
            mode="bicubic",
            align_corners=False,
        ).squeeze()                            # (H, W)

        depth_map = depth_tensor.cpu().numpy().astype(np.float32)

        # Normalised visualisation (0–255)
        d_min, d_max = depth_map.min(), depth_map.max()
        if d_max - d_min > 1e-6:
            depth_norm = ((depth_map - d_min) / (d_max - d_min) * 255).astype(
                np.uint8
            )
        else:
            depth_norm = np.zeros_like(depth_map, dtype=np.uint8)

        logger.info(
            "Depth estimation complete — range [%.2f, %.2f]", d_min, d_max
        )
        return DepthResult(depth_map=depth_map, depth_normalized=depth_norm)
