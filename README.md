# 🦯 Smart Vision Aid

**AI-Powered Blind Assistance System** — Scene understanding from a single image using deep learning and LLM reasoning.

The system analyses a photograph and generates natural-language navigation guidance for visually impaired users by combining **object detection**, **depth estimation**, **danger assessment**, and **Groq LLM reasoning** (Llama 3.3 70B).

---

## 🏗️ Architecture

```
Input Image
  │
  ├──► YOLO26 Segmentation ──► detected objects + masks
  │
  ├──► Depth Anything V2 ────► depth map
  │
  └──► Fusion Layer ──────────► per-object distance (metres)
          │
          ├──► Danger Engine ─► danger scores
          │
          ├──► Scene Builder ─► structured scene JSON
          │
          └──► Groq LLM ─────► natural navigation guidance
```

---

## 📂 Project Structure

```
Smart Vision Aid/
│
├── main.py              # CLI entry point
├── server.py            # FastAPI REST API
├── config.py            # Central configuration
├── requirements.txt     # Python dependencies
├── setup_venv.bat       # Windows venv setup script
├── setup_venv.sh        # Linux/Mac venv setup script
├── .env.example         # Environment variable template
├── .gitignore
│
├── modules/
│   ├── __init__.py
│   ├── image_loader.py  # Load images from path or URL
│   ├── yolo_module.py   # YOLO26 instance segmentation
│   ├── depth_module.py  # Depth Anything V2 estimation
│   ├── fusion_module.py # Merge detections + depth
│   ├── scene_builder.py # Build structured scene JSON
│   ├── danger_engine.py # Danger scoring system
│   ├── llm_module.py    # Groq LLM navigation guidance
│   ├── visualization.py # Annotated output images
│   └── utils.py         # Shared utilities
│
├── outputs/             # Generated output images & JSON
├── test_images/         # Place your test images here
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.11+**
- **pip**
- **NVIDIA GPU + CUDA** (recommended but not required — CPU fallback is supported)
- **Groq API key** (for LLM navigation guidance — free at [console.groq.com](https://console.groq.com))

### 1. Setup Virtual Environment

**Windows:**
```batch
setup_venv.bat
```

**Linux / Mac:**
```bash
chmod +x setup_venv.sh
./setup_venv.sh
```

**Or manually:**
```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install --upgrade pip
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
copy .env.example .env        # Windows
# cp .env.example .env        # Linux/Mac
```

Edit `.env` and add your Groq API key:
```
GROQ_API_KEY=gsk_your-actual-key-here
```

### 3. Run on an Image

**From a local file:**
```bash
python main.py --source test_images/street.jpg
```

**From a URL:**
```bash
python main.py --source "https://example.com/photo.jpg"
```

**Skip LLM (no API key needed):**
```bash
python main.py --source test_images/street.jpg --no-llm
```

**Save scene JSON:**
```bash
python main.py --source test_images/street.jpg --save-json
```

> **Note:** The YOLO26 model (`yolo26n-seg.pt`) and Depth Anything V2 model will be **downloaded automatically** on first run.

---

## 🌐 FastAPI Server

Start the REST API:
```bash
uvicorn server:app --host 0.0.0.0 --port 8000
```

### Endpoints

| Method | Path           | Description              |
|--------|----------------|--------------------------|
| GET    | `/health`      | Health check             |
| POST   | `/analyze`     | Upload image file        |
| POST   | `/analyze-url` | Analyse image from URL   |

### Examples

**Upload an image:**
```bash
curl -X POST http://localhost:8000/analyze \
  -F "file=@test_images/street.jpg"
```

**Analyse from URL:**
```bash
curl -X POST http://localhost:8000/analyze-url \
  -H "Content-Type: application/json" \
  -d "{\"url\": \"https://example.com/photo.jpg\"}"
```

**Interactive docs:** Visit `http://localhost:8000/docs` for Swagger UI.

---

## 📋 Example Output

### Scene JSON
```json
{
  "scene_summary": {
    "total_objects": 3,
    "path_clear": false,
    "overall_danger": "high"
  },
  "objects": [
    {
      "name": "car",
      "distance_meters": 1.25,
      "horizontal_position": "center",
      "vertical_position": "middle",
      "danger_score": 0.95,
      "danger_label": "high",
      "confidence": 0.92
    },
    {
      "name": "person",
      "distance_meters": 3.40,
      "horizontal_position": "left",
      "vertical_position": "middle",
      "danger_score": 0.22,
      "danger_label": "low",
      "confidence": 0.88
    },
    {
      "name": "bench",
      "distance_meters": 2.10,
      "horizontal_position": "right",
      "vertical_position": "bottom",
      "danger_score": 0.35,
      "danger_label": "low",
      "confidence": 0.76
    }
  ]
}
```

### LLM Navigation Guidance
> "There is a car about 1.2 metres directly ahead of you. Stop and move to the right to go around it safely. A person is walking on your left at about 3 metres — no immediate danger."

### Output Images

The system generates three output images in `./outputs/`:
- **`_original.jpg`** — the input image
- **`_annotated.jpg`** — overlaid with masks, bounding boxes, labels, distances, and danger levels
- **`_depth.jpg`** — colorized depth map (Inferno colourmap)

---

## ⚙️ Configuration

All settings are in `config.py` and can be overridden via environment variables:

| Variable              | Default                                      | Description                        |
|-----------------------|----------------------------------------------|------------------------------------|
| `YOLO_MODEL`          | `yolo26n-seg.pt`                             | YOLO model file                    |
| `YOLO_CONF_THRESHOLD` | `0.35`                                       | Detection confidence threshold     |
| `DEPTH_MODEL`         | `depth-anything/Depth-Anything-V2-Small-hf`  | HuggingFace depth model ID         |
| `DEPTH_SCALE_FACTOR`  | `10.0`                                       | Depth-to-metres calibration scale  |
| `DEPTH_OFFSET`        | `0.0`                                        | Depth-to-metres calibration offset |
| `IMAGE_MAX_SIZE`      | `1024`                                       | Max image dimension (pixels)       |
| `GROQ_MODEL`          | `llama-3.3-70b-versatile`                    | Groq model for guidance            |
| `GROQ_MAX_TOKENS`     | `300`                                        | Max response tokens                |
| `OUTPUT_DIR`          | `./outputs`                                  | Output directory                   |

---

## 🧩 Module Reference

| Module             | Purpose                                           |
|--------------------|---------------------------------------------------|
| `image_loader.py`  | Load images from local paths or URLs               |
| `yolo_module.py`   | YOLO26 instance segmentation with mask extraction  |
| `depth_module.py`  | Depth Anything V2 monocular depth estimation       |
| `fusion_module.py` | Merge segmentation masks with depth map            |
| `scene_builder.py` | Build structured scene JSON with positions         |
| `danger_engine.py` | Score object danger (distance + class + position)  |
| `llm_module.py`    | Generate navigation guidance via Groq (Llama 3.3)  |
| `visualization.py` | Draw annotated output images                       |
| `utils.py`         | Shared helpers (device, logging, file utilities)   |

---

## 🔮 Future Roadmap

The architecture is designed for easy extension:

- 🎥 **Realtime camera input** — swap `image_loader` for a video stream
- 🔌 **WebSocket streaming** — extend `server.py` with `WebSocketEndpoint`
- 🏷️ **Object tracking** — add DeepSORT or ByteTrack for temporal tracking
- 📱 **Mobile app integration** — the REST API is already mobile-ready
- ☁️ **Cloud deployment** — containerise with Docker
- 🔊 **Text-to-speech** — pipe LLM output to TTS (e.g. `pyttsx3`, Google TTS)
- ⚡ **GPU inference server** — use TensorRT / ONNX for faster inference
- 🔐 **Authentication** — add API key auth to FastAPI endpoints

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| `ModuleNotFoundError` | Ensure venv is activated: `venv\Scripts\activate` |
| CUDA out of memory | Use a smaller model or set `DEVICE=cpu` in `.env` |
| Model download fails | Check internet connection; models download from Ultralytics / HuggingFace |
| Groq API error | Verify `GROQ_API_KEY` in `.env`; use `--no-llm` to skip |
| Empty detections | Try a lower `YOLO_CONF_THRESHOLD` (e.g. `0.25`) |
| Inaccurate distances | Adjust `DEPTH_SCALE_FACTOR` with known reference measurements |

---

## 📄 License

This project is for educational and research purposes.

---

*Built with ❤️ for accessibility.*
