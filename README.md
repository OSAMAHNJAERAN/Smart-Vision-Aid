# 🦯 Smart Vision Aid

**AI-Powered Blind Assistance System** — A full-stack mobile + AI application combining an Expo React Native frontend with a Python FastAPI backend.

---

## 📂 Project Structure

```
Smart Vision Aid/
├── frontend/          ← Expo React Native mobile app
│   ├── src/
│   │   ├── components/
│   │   ├── screens/
│   │   ├── services/
│   │   │   ├── apiClient.ts      ← Calls the backend API
│   │   │   └── aiMockService.ts  ← Real API + mock fallback
│   │   └── ...
│   ├── assets/
│   ├── app.json
│   ├── package.json
│   └── .env              ← EXPO_PUBLIC_API_URL goes here
│
├── backend/           ← Python FastAPI + AI models
│   ├── modules/
│   │   ├── yolo_module.py
│   │   ├── depth_module.py
│   │   ├── fusion_module.py
│   │   ├── danger_engine.py
│   │   ├── llm_module.py
│   │   └── ...
│   ├── server.py          ← FastAPI server (with CORS)
│   ├── main.py            ← CLI entry point
│   ├── config.py
│   ├── requirements.txt
│   └── .env               ← GROQ_API_KEY goes here
│
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### 1. Start the Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac

pip install -r requirements.txt

# Copy and edit .env
copy .env.example .env
# Set your GROQ_API_KEY in .env

# Start the server
uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://<YOUR_IP>:8000`. Visit `/docs` for the Swagger UI.

### 2. Start the Frontend

```bash
cd frontend

# Copy and edit .env
copy .env.example .env
# Set EXPO_PUBLIC_API_URL to your backend IP, e.g.:
# EXPO_PUBLIC_API_URL=http://192.168.1.100:8000

npm install
npm start
```

> **Important:** Use your computer's **LAN IP address** (not `localhost`) in `EXPO_PUBLIC_API_URL` so the phone/emulator can reach the backend.

### 3. How they connect

```
Phone / Emulator (Expo)
       │
       │  HTTP POST /analyze  (image upload)
       ▼
  FastAPI Backend (Python)
       │
       ├── YOLO segmentation
       ├── Depth estimation
       ├── Danger scoring
       └── Groq LLM guidance
       │
       ▼
  JSON response → displayed in the app
```

The frontend tries the real backend first. If the backend is offline, it gracefully falls back to mock/demo data.

---

## 📋 API Endpoints

| Method | Path           | Description              |
|--------|----------------|--------------------------|
| GET    | `/health`      | Health check             |
| POST   | `/analyze`     | Upload image file        |
| POST   | `/analyze-url` | Analyse image from URL   |

---

## 📱 Frontend Details

- **Stack:** Expo SDK 56, React Native, TypeScript, React Navigation
- **Auth:** Mock email/password + Google OAuth flows
- **AI:** Real backend integration with mock fallback
- See [frontend/TEST_REPORT.md](frontend/TEST_REPORT.md) for verified results

## 🧠 Backend Details

- **Stack:** Python 3.11+, FastAPI, YOLO26, Depth Anything V2, Groq LLM
- **CLI:** `python main.py --source <image>` for single-image analysis
- **GPU:** CUDA recommended but CPU fallback supported

---

*Built with ❤️ for accessibility.*
