# TerraGuard – AI-Powered Disaster Prediction and Early Warning System

TerraGuard is a full-stack disaster intelligence and early warning prototype combining historical disaster records, DEM/satellite-derived terrain characteristics, real-time weather & rainfall forecasts, and explainable Scikit-learn risk modeling.

> **Scientific & Safety Notice:** TerraGuard generates preliminary AI-based risk assessments for situational awareness and decision support. It is **not** an official government emergency warning system. Always follow official advisories from agencies such as IMD, NDMA, GSI, and local emergency management authorities.

## Architecture

- **Frontend (`frontend/`)**: React + Vite + Tailwind-inspired dark GIS control-room CSS + Leaflet.js (7 switchable layers) + Recharts analytics.
- **Backend (`backend/`)**: Python + FastAPI + SQLite + Scikit-learn (Random Forest & Gradient Boosting) + ReportLab PDF export.
- **External Data Integrations (with transparent offline demonstration fallback)**:
  - Real-time weather & 7-day forecast: Open-Meteo Forecast API (or optional OpenWeatherMap via `.env`).
  - Elevation (DEM): Open-Meteo Elevation API (Copernicus/SRTM 30m–90m).
  - Geocoding & Place Search: OpenStreetMap Nominatim.
  - Historical Disaster Dataset: Curated documented events from NDMA, IMD, GSI, EM-DAT, and NASA Earth Observatory.

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
