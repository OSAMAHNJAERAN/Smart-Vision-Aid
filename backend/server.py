"""
Smart Vision Aid — FastAPI Server
===================================
REST API for the blind-assistance pipeline.

Run with::

    uvicorn server:app --host 0.0.0.0 --port 8000 --reload

Endpoints
---------
- ``POST /analyze``      — upload an image file
- ``POST /analyze-url``  — provide an image URL
- ``GET  /health``       — health check
"""

from __future__ import annotations

import io
import json
import time
from typing import Optional

import cv2
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

import config
from modules.image_loader import load_image, resize_image
from modules.yolo_module import YOLOSegmenter
from modules.depth_module import DepthEstimator
from modules.fusion_module import fuse
from modules.scene_builder import estimate_position, build_scene
from modules.danger_engine import DangerEngine
from modules.llm_module import LLMNavigator
from modules.visualization import draw_results, save_outputs
from modules.utils import setup_logger, timestamp_filename

logger = setup_logger("server")

# ── App ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smart Vision Aid API",
    description="AI-powered blind-assistance scene analysis",
    version="1.0.0",
)

# ── CORS — allow the Expo mobile app to reach this API ────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Lazy-loaded singletons (initialised on first request) ─────────────
_yolo: Optional[YOLOSegmenter] = None
_depth: Optional[DepthEstimator] = None
_danger: Optional[DangerEngine] = None
_llm: Optional[LLMNavigator] = None


def _get_yolo() -> YOLOSegmenter:
    global _yolo
    if _yolo is None:
        _yolo = YOLOSegmenter(
            model_path=config.YOLO_MODEL,
            device=config.DEVICE,
            conf=config.YOLO_CONF_THRESHOLD,
            iou=config.YOLO_IOU_THRESHOLD,
            max_det=config.YOLO_MAX_DETECTIONS,
        )
    return _yolo


def _get_depth() -> DepthEstimator:
    global _depth
    if _depth is None:
        _depth = DepthEstimator(
            model_id=config.DEPTH_MODEL,
            device=config.DEVICE,
        )
    return _depth


def _get_danger() -> DangerEngine:
    global _danger
    if _danger is None:
        _danger = DangerEngine()
    return _danger


def _get_llm() -> LLMNavigator:
    global _llm
    if _llm is None:
        _llm = LLMNavigator(
            api_key=config.GROQ_API_KEY,
            base_url=config.GROQ_BASE_URL,
            model=config.GROQ_MODEL,
            max_tokens=config.GROQ_MAX_TOKENS,
            temperature=config.GROQ_TEMPERATURE,
        )
    return _llm


# ── Request / response models ────────────────────────────────────────

class AnalyzeURLRequest(BaseModel):
    url: str


# ── Shared pipeline ──────────────────────────────────────────────────

async def _run_pipeline(image: np.ndarray) -> dict:
    """Run the full analysis pipeline on a BGR image and return the result."""
    t0 = time.time()
    image = resize_image(image, max_size=config.IMAGE_MAX_SIZE)
    h, w = image.shape[:2]

    # YOLO
    yolo = _get_yolo()
    detections = yolo.predict(image)
    if not detections:
        return {
            "scene": {"scene_summary": {"total_objects": 0, "path_clear": True, "overall_danger": "none"}, "objects": []},
            "guidance": "No objects detected. The path appears clear.",
            "processing_time_seconds": round(time.time() - t0, 2),
        }

    # Depth
    depth_est = _get_depth()
    depth_result = depth_est.estimate(image)

    # Fusion
    fused_objects = fuse(
        detections,
        depth_result.depth_map,
        scale_factor=config.DEPTH_SCALE_FACTOR,
        offset=config.DEPTH_OFFSET,
        min_distance=config.DEPTH_MIN_DISTANCE,
        max_distance=config.DEPTH_MAX_DISTANCE,
    )

    if not fused_objects:
        return {
            "scene": {"scene_summary": {"total_objects": 0, "path_clear": True, "overall_danger": "none"}, "objects": []},
            "guidance": "Could not estimate distances. Proceed with caution.",
            "processing_time_seconds": round(time.time() - t0, 2),
        }

    # Positions & danger
    positions = [estimate_position(obj.center, (h, w)) for obj in fused_objects]
    danger_engine = _get_danger()
    dangers = [
        danger_engine.assess(obj.class_name, obj.distance_meters, pos["horizontal_position"])
        for obj, pos in zip(fused_objects, positions)
    ]

    # Scene JSON
    scene_json = build_scene(fused_objects, (h, w), dangers, positions)

    # LLM guidance (async)
    llm = _get_llm()
    guidance = await llm.generate_guidance_async(scene_json)

    # Save visualizations
    annotated = draw_results(image, fused_objects, dangers, positions)
    prefix = timestamp_filename("api", "")[:-1]
    save_outputs(
        original=image,
        annotated=annotated,
        depth_normalized=depth_result.depth_normalized,
        output_dir=config.OUTPUT_DIR,
        prefix=prefix,
    )

    elapsed = round(time.time() - t0, 2)
    return {
        "scene": scene_json,
        "guidance": guidance,
        "processing_time_seconds": elapsed,
    }


# ── Endpoints ─────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    """Health-check endpoint."""
    return {"status": "ok", "device": config.DEVICE}


@app.post("/analyze")
async def analyze_upload(file: UploadFile = File(...)):
    """Analyze an uploaded image file."""
    contents = await file.read()
    data = np.frombuffer(contents, dtype=np.uint8)
    image = cv2.imdecode(data, cv2.IMREAD_COLOR)
    if image is None:
        raise HTTPException(status_code=400, detail="Could not decode uploaded image.")

    result = await _run_pipeline(image)
    return JSONResponse(content=result)


@app.post("/analyze-url")
async def analyze_url(request: AnalyzeURLRequest):
    """Analyze an image from a URL."""
    try:
        image = load_image(request.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    result = await _run_pipeline(image)
    return JSONResponse(content=result)
