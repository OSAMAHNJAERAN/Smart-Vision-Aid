# 🦯 Smart Vision Aid (Full System)

This repository contains both the **Frontend** (Expo React Native mobile application) and the **Backend** (Python FastAPI with AI models) for the Smart Vision Aid project.

---

## 📱 Frontend (Mobile App)

Smart Vision Aid is a real **Expo React Native mobile application prototype** for Android and iOS. 

### Stack
- Expo SDK 56
- React Native + TypeScript
- React Navigation native stack and bottom tabs
- React Native `StyleSheet`
- Expo SecureStore for the mock session
- AsyncStorage for persistent settings and onboarding
- Expo Camera, Location, and Audio permission APIs
- Expo Speech for text-to-speech feedback

### Run
```powershell
npm install
npm run start
```
Use the Expo terminal controls to open Expo Go or a configured emulator.

### Authentication
Email/password and **Continue with Google** are clean mock flows. Sessions are stored with Expo SecureStore.

### Mock AI Integration
Mock functions are in `src/services/aiMockService.ts`. Speech is isolated in `src/services/speechService.ts`.

---

## 🧠 Backend (AI & FastAPI)

**AI-Powered Blind Assistance System** — Scene understanding from a single image using deep learning and LLM reasoning.

The system analyses a photograph and generates natural-language navigation guidance for visually impaired users by combining **object detection**, **depth estimation**, **danger assessment**, and **Groq LLM reasoning**.

### Quick Start
**Prerequisites:** Python 3.11+, pip, NVIDIA GPU + CUDA (recommended), Groq API key.

1. **Setup Virtual Environment:**
   ```batch
   setup_venv.bat
   ```
2. **Configure Environment:**
   Copy `.env.example` to `.env` and set your `GROQ_API_KEY`.
3. **Run on an Image:**
   ```bash
   python main.py --source test_images/street.jpg
   ```
4. **Start FastAPI Server:**
   ```bash
   uvicorn server:app --host 0.0.0.0 --port 8000
   ```
   Interactive docs: `http://localhost:8000/docs`

### Output
Generates scene summary JSON and annotated images in the `outputs/` directory.
