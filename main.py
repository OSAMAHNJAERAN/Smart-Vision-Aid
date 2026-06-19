"""
Smart Vision Aid — CLI Entry Point
====================================
Run the full pipeline on a single image from the command line.

Usage::

    python main.py --source path/to/image.jpg
    python main.py --source https://example.com/photo.jpg
"""

from __future__ import annotations

import argparse
import json
import sys
import time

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

logger = setup_logger("main")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Smart Vision Aid — AI-powered blind-assistance system",
    )
    parser.add_argument(
        "--source",
        type=str,
        required=True,
        help="Path to a local image or an HTTP(S) image URL.",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default=config.OUTPUT_DIR,
        help=f"Directory to save output images (default: {config.OUTPUT_DIR}).",
    )
    parser.add_argument(
        "--no-llm",
        action="store_true",
        help="Skip the LLM guidance step (useful for testing without an API key).",
    )
    parser.add_argument(
        "--save-json",
        action="store_true",
        help="Also save the scene JSON to a file in the output directory.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    t_start = time.time()

    # ── 1. Load & resize image ────────────────────────────────────────
    logger.info("═" * 60)
    logger.info("SMART VISION AID — Processing started")
    logger.info("═" * 60)

    try:
        image = load_image(args.source)
    except ValueError as exc:
        logger.error("Image loading failed: %s", exc)
        sys.exit(1)

    image = resize_image(image, max_size=config.IMAGE_MAX_SIZE)
    h, w = image.shape[:2]
    logger.info("Image ready — %d × %d", w, h)

    # ── 2. YOLO segmentation ─────────────────────────────────────────
    logger.info("─" * 40)
    logger.info("Running YOLO26 segmentation…")
    yolo = YOLOSegmenter(
        model_path=config.YOLO_MODEL,
        device=config.DEVICE,
        conf=config.YOLO_CONF_THRESHOLD,
        iou=config.YOLO_IOU_THRESHOLD,
        max_det=config.YOLO_MAX_DETECTIONS,
    )
    import os
    prefix = timestamp_filename("scene", "")[:-1]
    yolo_plot_path = os.path.join(args.output_dir, f"{prefix}_yolo_only.jpg")
    detections = yolo.predict(image, save_plot_path=yolo_plot_path)

    if not detections:
        logger.warning("No objects detected — the scene appears empty.")
        print("\n🔍 No objects detected in the image.")
        sys.exit(0)

    for det in detections:
        logger.info("  • %s (%.0f%%)", det.class_name, det.confidence * 100)

    # ── 3. Depth estimation ───────────────────────────────────────────
    logger.info("─" * 40)
    logger.info("Running Depth Anything V2…")
    depth_est = DepthEstimator(
        model_id=config.DEPTH_MODEL,
        device=config.DEVICE,
    )
    depth_result = depth_est.estimate(image)

    # ── 4. Fusion ─────────────────────────────────────────────────────
    logger.info("─" * 40)
    logger.info("Fusing detections with depth map…")
    fused_objects = fuse(
        detections,
        depth_result.depth_map,
        scale_factor=config.DEPTH_SCALE_FACTOR,
        offset=config.DEPTH_OFFSET,
        min_distance=config.DEPTH_MIN_DISTANCE,
        max_distance=config.DEPTH_MAX_DISTANCE,
    )

    if not fused_objects:
        logger.warning("Fusion produced no valid objects.")
        print("\n⚠️  Could not estimate distances for any detected objects.")
        sys.exit(0)

    # ── 5. Position estimation ────────────────────────────────────────
    positions = [
        estimate_position(obj.center, (h, w)) for obj in fused_objects
    ]

    # ── 6. Danger assessment ──────────────────────────────────────────
    logger.info("─" * 40)
    logger.info("Assessing danger levels…")
    danger_engine = DangerEngine()
    dangers = [
        danger_engine.assess(
            obj.class_name,
            obj.distance_meters,
            pos["horizontal_position"],
        )
        for obj, pos in zip(fused_objects, positions)
    ]

    for obj, danger, pos in zip(fused_objects, dangers, positions):
        logger.info(
            "  • %-12s  %.1fm  %-13s  danger=%s (%.2f)",
            obj.class_name,
            obj.distance_meters,
            pos["horizontal_position"],
            danger.label,
            danger.score,
        )

    # ── 7. Build scene JSON ───────────────────────────────────────────
    logger.info("─" * 40)
    scene_json = build_scene(fused_objects, (h, w), dangers, positions)

    # ── 8. LLM guidance ──────────────────────────────────────────────
    logger.info("─" * 40)
    if args.no_llm:
        logger.info("LLM step skipped (--no-llm flag)")
        guidance = LLMNavigator._fallback_guidance(scene_json)
    else:
        logger.info("Generating LLM navigation guidance…")
        llm = LLMNavigator(
            api_key=config.GROQ_API_KEY,
            base_url=config.GROQ_BASE_URL,
            model=config.GROQ_MODEL,
            max_tokens=config.GROQ_MAX_TOKENS,
            temperature=config.GROQ_TEMPERATURE,
        )
        guidance = llm.generate_guidance(scene_json)

    # ── 9. Visualization & save ───────────────────────────────────────
    logger.info("─" * 40)
    logger.info("Generating visualizations…")
    annotated = draw_results(image, fused_objects, dangers, positions)
    # prefix is already defined earlier
    output_paths = save_outputs(
        original=image,
        annotated=annotated,
        depth_normalized=depth_result.depth_normalized,
        output_dir=args.output_dir,
        prefix=prefix,
    )

    output_paths["yolo_only"] = yolo_plot_path

    # Optionally save JSON
    if args.save_json:
        import os
        json_path = os.path.join(args.output_dir, f"{prefix}_scene.json")
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(scene_json, f, indent=2)
        output_paths["scene_json"] = json_path
        logger.info("Scene JSON saved to %s", json_path)

    # ── 10. Print results ─────────────────────────────────────────────
    elapsed = time.time() - t_start
    logger.info("═" * 60)
    logger.info("Processing complete in %.1f seconds", elapsed)
    logger.info("═" * 60)

    print("\n" + "=" * 60)
    print("📋 SCENE ANALYSIS")
    print("=" * 60)
    print(json.dumps(scene_json, indent=2))

    print("\n" + "=" * 60)
    print("🗣️  NAVIGATION GUIDANCE")
    print("=" * 60)
    print(guidance)

    print("\n" + "=" * 60)
    print("💾 OUTPUT FILES")
    print("=" * 60)
    for key, path in output_paths.items():
        print(f"  {key}: {path}")
    print(f"\n⏱️  Total time: {elapsed:.1f}s")


if __name__ == "__main__":
    main()
