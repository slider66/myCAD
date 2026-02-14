# MyCAD Vision Engine

A powerful web tool to convert photos of flat mechanical parts into accurate, scaled DXF files for Laser/CNC cutting.

## 🚀 Features

- **Dual Processing Engine**:
  - **🤖 AI Enhanced (Gemini Pro)**: Semantic understanding of parts.
    - _Technical Mode_: Enforces centerlines, perfect circles, and symmetries. Ignored stroke thickness.
    - _Artistic Mode_: Fluid tracing for organic shapes.
  - **⚡ Standard (OpenCV)**: Fast, edge-based detection fallback.
- **Precision Calibration**: Click-to-calibrate system to ensure real-world dimensions.
- **Interactive Canvas**: Pan, Zoom, and Split View (Image vs Vector).
- **DXF Export**: Generates clean `.dxf` files compatible with AutoCAD, Illustrator, and CNC software.

## 🛠️ Stack

- **Backend**: Python (FastAPI), OpenCV, Google Generative AI (Gemini), ezdxf.
- **Frontend**: React (Vite), TypeScript, Tailwind CSS.

## 🏁 Quick Start

### Prerequisites

- Node.js & Python 3.10+ installed.
- Google Cloud API Key (for AI features).

### 1. Setup Backend

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add GEMINI_API_KEY
```

### 2. Setup Frontend

```bash
cd frontend

1.  **Upload**: Select a photo of your part. Ensure good lighting and contrast.
2.  **Calibrate**:
    - Click "Calibrate Tool".
    - Click Point A and Point B on a known dimension (e.g., total width).
    - Enter the real distance in mm.
    - Click the Checkmark button.
3.  **Export**: Click "Export DXF" to download the file.

## Web Integration (merle.es)

The frontend logic is encapsulated in `frontend/src/features/vision`. You can copy this folder to your existing React project.
Ensure the Python backend is deployed as a microservice (e.g., Cloud Run) and accessible via HTTPS.
```
