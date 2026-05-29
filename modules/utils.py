"""
Smart Vision Aid — Shared Utilities
====================================
Helper functions used across multiple modules.
"""

import os
import logging
from datetime import datetime

import torch


def get_device() -> torch.device:
    """Return the best available torch device (CUDA → CPU)."""
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


def ensure_dir(path: str) -> str:
    """Create *path* (and parents) if it doesn't exist.  Returns *path*."""
    os.makedirs(path, exist_ok=True)
    return path


def timestamp_filename(prefix: str = "result", ext: str = "jpg") -> str:
    """Generate a filename like ``result_20260529_223015.jpg``."""
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    return f"{prefix}_{ts}.{ext}"


def setup_logger(name: str, level: int = logging.INFO) -> logging.Logger:
    """Create a console logger with a clean format."""
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler()
        fmt = logging.Formatter(
            "[%(asctime)s] %(name)s — %(levelname)s — %(message)s",
            datefmt="%H:%M:%S",
        )
        handler.setFormatter(fmt)
        logger.addHandler(handler)
    logger.setLevel(level)
    return logger
