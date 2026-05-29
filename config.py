"""
Smart Vision Aid — Central Configuration
=========================================
All tuneable parameters in one place. Values can be overridden via
environment variables where noted.
"""

import os
import torch
from dotenv import load_dotenv

# Load .env file if present
load_dotenv()

# ── Device ────────────────────────────────────────────────────────────
DEVICE: str = "cuda" if torch.cuda.is_available() else "cpu"

# ── YOLO Segmentation ────────────────────────────────────────────────
YOLO_MODEL: str = os.getenv("YOLO_MODEL", "yolo26n-seg.pt")
YOLO_CONF_THRESHOLD: float = float(os.getenv("YOLO_CONF_THRESHOLD", "0.35"))
YOLO_IOU_THRESHOLD: float = float(os.getenv("YOLO_IOU_THRESHOLD", "0.50"))
YOLO_MAX_DETECTIONS: int = int(os.getenv("YOLO_MAX_DETECTIONS", "20"))

# ── Depth Anything V2 ────────────────────────────────────────────────
DEPTH_MODEL: str = os.getenv(
    "DEPTH_MODEL", "depth-anything/Depth-Anything-V2-Small-hf"
)

# Heuristic calibration for relative-depth → meters conversion.
# Formula:  distance_m = DEPTH_SCALE_FACTOR / (median_depth + ε) + DEPTH_OFFSET
# These defaults produce *approximate* distances and should be refined
# with real-world calibration data for production use.
DEPTH_SCALE_FACTOR: float = float(os.getenv("DEPTH_SCALE_FACTOR", "10.0"))
DEPTH_OFFSET: float = float(os.getenv("DEPTH_OFFSET", "0.0"))
DEPTH_MIN_DISTANCE: float = 0.1   # metres — clamp floor
DEPTH_MAX_DISTANCE: float = 30.0  # metres — clamp ceiling

# ── Image Processing ─────────────────────────────────────────────────
IMAGE_MAX_SIZE: int = int(os.getenv("IMAGE_MAX_SIZE", "1024"))

# ── Groq LLM (OpenAI-compatible API) ─────────────────────────────────
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
GROQ_BASE_URL: str = "https://api.groq.com/openai/v1"
GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
GROQ_MAX_TOKENS: int = int(os.getenv("GROQ_MAX_TOKENS", "300"))
GROQ_TEMPERATURE: float = float(os.getenv("GROQ_TEMPERATURE", "0.4"))

# ── Output ────────────────────────────────────────────────────────────
OUTPUT_DIR: str = os.getenv("OUTPUT_DIR", "./outputs")

# ── FastAPI Server ────────────────────────────────────────────────────
SERVER_HOST: str = os.getenv("SERVER_HOST", "0.0.0.0")
SERVER_PORT: int = int(os.getenv("SERVER_PORT", "8000"))
