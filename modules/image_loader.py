"""
Smart Vision Aid — Image Loader
================================
Load images from local paths or URLs and prepare them for the pipeline.
"""

from __future__ import annotations

import re
from io import BytesIO
from urllib.parse import urlparse

import cv2
import numpy as np
import requests
from PIL import Image

from modules.utils import setup_logger

logger = setup_logger(__name__)

# Simple regex to detect URLs
_URL_PATTERN = re.compile(r"^https?://", re.IGNORECASE)


def _is_url(source: str) -> bool:
    """Check whether *source* looks like an HTTP(S) URL."""
    return bool(_URL_PATTERN.match(source))


def load_image(source: str) -> np.ndarray:
    """Load an image from a local file path **or** a URL.

    Parameters
    ----------
    source : str
        Path to a local file, or an ``http(s)://`` URL.

    Returns
    -------
    np.ndarray
        BGR image as loaded by OpenCV (``uint8``, shape ``H×W×3``).

    Raises
    ------
    ValueError
        If the image cannot be loaded or decoded.
    """
    if _is_url(source):
        return _load_from_url(source)
    return _load_from_path(source)


def _load_from_url(url: str) -> np.ndarray:
    """Download an image from *url* and decode it."""
    logger.info("Downloading image from URL: %s", url)
    try:
        response = requests.get(url, timeout=30, stream=True)
        response.raise_for_status()
    except requests.RequestException as exc:
        raise ValueError(f"Failed to download image from URL: {exc}") from exc

    data = np.frombuffer(response.content, dtype=np.uint8)
    image = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError(f"Could not decode image from URL: {url}")
    logger.info("Downloaded image — shape %s", image.shape)
    return image


def _load_from_path(path: str) -> np.ndarray:
    """Read an image from a local file *path*."""
    logger.info("Loading image from path: %s", path)
    image = cv2.imread(path, cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError(
            f"Could not read image at '{path}'. "
            "Check the path exists and the file is a valid image."
        )
    logger.info("Loaded image — shape %s", image.shape)
    return image


def resize_image(image: np.ndarray, max_size: int = 1024) -> np.ndarray:
    """Resize *image* so its longest side is at most *max_size* pixels,
    preserving the aspect ratio.

    If the image is already smaller, it is returned unchanged.
    """
    h, w = image.shape[:2]
    if max(h, w) <= max_size:
        return image

    scale = max_size / max(h, w)
    new_w = int(w * scale)
    new_h = int(h * scale)
    resized = cv2.resize(image, (new_w, new_h), interpolation=cv2.INTER_AREA)
    logger.info("Resized image from %dx%d to %dx%d", w, h, new_w, new_h)
    return resized


def to_pil(image_bgr: np.ndarray) -> Image.Image:
    """Convert a BGR NumPy array to a PIL RGB Image."""
    return Image.fromarray(cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB))
