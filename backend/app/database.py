"""SQLite database initialization and spatial helpers for TerraGuard."""

import math
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Generator

from app.config import settings


def _resolve_db_path() -> Path:
    url = settings.database_url
    if url.startswith("sqlite:///"):
        raw = url.replace("sqlite:///", "", 1)
        p = Path(raw)
        if not p.is_absolute():
            # Serverless environments (e.g. Vercel) have a read-only filesystem except /tmp
            if os.environ.get("VERCEL"):
                return Path("/tmp") / p.name
            p = Path(__file__).resolve().parent.parent / p
        return p
    if os.environ.get("VERCEL"):
        return Path("/tmp/terraguard.db")
    return Path(__file__).resolve().parent.parent / "terraguard.db"


DB_PATH = _resolve_db_path()


@contextmanager
def get_db() -> Generator[sqlite3.Connection, None, None]:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    os.makedirs(DB_PATH.parent, exist_ok=True)
    with get_db() as conn:
        cur = conn.cursor()
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS monitored_locations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                region TEXT NOT NULL,
                country TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                elevation_m REAL NOT NULL,
                slope_deg REAL NOT NULL,
                river_distance_km REAL NOT NULL,
                vegetation_ndvi REAL NOT NULL,
                drainage_index REAL NOT NULL,
                terrain_type TEXT NOT NULL,
                land_cover TEXT NOT NULL,
                soil_permeability TEXT NOT NULL,
                primary_hazard TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS historical_disasters (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_title TEXT NOT NULL,
                disaster_type TEXT NOT NULL,
                location_name TEXT NOT NULL,
                region TEXT NOT NULL,
                country TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                event_date TEXT NOT NULL,
                severity TEXT NOT NULL,
                rainfall_mm_72h REAL,
                fatalities_reported INTEGER,
                affected_population_note TEXT,
                damage_record TEXT NOT NULL,
                data_source TEXT NOT NULL,
                source_url TEXT NOT NULL,
                verified_record INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                location_name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                disaster_type TEXT NOT NULL,
                risk_category TEXT NOT NULL,
                risk_score REAL NOT NULL,
                title TEXT NOT NULL,
                summary TEXT NOT NULL,
                contributing_factors TEXT NOT NULL,
                precautions TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1,
                is_official_government_alert INTEGER NOT NULL DEFAULT 0,
                data_mode TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS prediction_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                location_name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                disaster_type TEXT NOT NULL,
                risk_category TEXT NOT NULL,
                risk_score REAL NOT NULL,
                confidence_note TEXT NOT NULL,
                explanation TEXT NOT NULL,
                data_mode TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute great-circle distance between two WGS84 coordinates in kilometers."""
    r = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))
