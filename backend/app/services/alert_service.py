"""Early warning alert generation and management service.

All generated alerts are explicitly marked as TerraGuard preliminary AI risk advisories
and NEVER represented as official government emergency warnings.
"""

import json
from datetime import datetime, timezone
from typing import List, Optional

from app.database import get_db
from app.schemas import AlertItem, AlertsResponse, SingleDisasterPrediction

NON_GOV_DISCLAIMER = (
    "TerraGuard AI Preliminary Risk Advisory — NOT an official government emergency warning. "
    "Always verify and follow official alerts issued by IMD, NDMA, GSI, CWC, or local civil authorities."
)


def create_alert_if_elevated(
    location_name: str,
    latitude: float,
    longitude: float,
    prediction: SingleDisasterPrediction,
    data_mode: str,
) -> Optional[int]:
    if prediction.risk_category not in ("High", "Critical"):
        return None

    title = f"{prediction.risk_category} {prediction.display_name} Advisory — {location_name}"
    factors_text = [
        f"{f.label}: {f.value_display} ({f.contribution_pct:.0f}% model weight)"
        for f in prediction.contributing_factors
        if f.direction == "increases_risk"
    ][:4]
    now_utc = datetime.now(timezone.utc).isoformat()

    with get_db() as conn:
        cur = conn.cursor()
        # Avoid duplicate identical active alert within the same location/type
        existing = cur.execute(
            """
            SELECT id FROM alerts
            WHERE location_name = ? AND disaster_type = ? AND is_active = 1
            ORDER BY id DESC LIMIT 1
            """,
            (location_name, prediction.disaster_type),
        ).fetchone()
        if existing:
            cur.execute(
                """
                UPDATE alerts
                SET risk_category = ?, risk_score = ?, title = ?, summary = ?,
                    contributing_factors = ?, precautions = ?, data_mode = ?, created_at = ?
                WHERE id = ?
                """,
                (
                    prediction.risk_category,
                    prediction.risk_score,
                    title,
                    prediction.explanation,
                    json.dumps(factors_text),
                    json.dumps(prediction.recommended_precautions),
                    data_mode,
                    now_utc,
                    existing["id"],
                ),
            )
            return int(existing["id"])

        cur.execute(
            """
            INSERT INTO alerts (
                location_name, latitude, longitude, disaster_type, risk_category,
                risk_score, title, summary, contributing_factors, precautions,
                is_active, is_official_government_alert, data_mode, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
            """,
            (
                location_name,
                latitude,
                longitude,
                prediction.disaster_type,
                prediction.risk_category,
                prediction.risk_score,
                title,
                prediction.explanation,
                json.dumps(factors_text),
                json.dumps(prediction.recommended_precautions),
                data_mode,
                now_utc,
            ),
        )
        return int(cur.lastrowid)


def seed_initial_alerts_if_empty() -> None:
    with get_db() as conn:
        count = conn.execute("SELECT COUNT(*) FROM alerts").fetchone()[0]
        if count > 0:
            return
        now_utc = datetime.now(timezone.utc).isoformat()
        initial_alerts = [
            (
                "Wayanad (Meppadi-Mundakkai)",
                11.5515,
                76.1328,
                "landslide",
                "High",
                68.4,
                "High Landslide Vulnerability Advisory — Wayanad Escarpment",
                "Elevated landslide vulnerability identified due to steep Western Ghats slopes (29.4 deg), weathered lateritic soil, and documented 2019/2024 debris-flow history.",
                json.dumps([
                    "Terrain Slope: 29.4 deg",
                    "Nearby Historical Events: 2 documented landslides",
                    "Drainage Convergence: 0.81 idx",
                ]),
                json.dumps([
                    "Monitor IMD district rainfall bulletins and KSDMA slope advisories.",
                    "Avoid travel along steep ghat cuts during intense rainfall spells.",
                    "Keep hillside storm-water drains unobstructed.",
                ]),
                1,
                "curated_reference",
                now_utc,
            ),
            (
                "Guwahati & Brahmaputra Floodplain",
                26.1445,
                91.7362,
                "flood",
                "High",
                64.2,
                "High Floodplain Vulnerability Advisory — Guwahati / Brahmaputra",
                "High baseline flood susceptibility along low-elevation alluvial floodplain (55 m ASL, 0.8 km from river) with recurring monsoon flood history.",
                json.dumps([
                    "River Proximity: 0.8 km",
                    "Elevation (DEM): 55.0 m",
                    "Drainage Convergence: 0.92 idx",
                ]),
                json.dumps([
                    "Track Central Water Commission (CWC) Brahmaputra gauge levels.",
                    "Verify neighborhood stormwater pumps and embankment integrity.",
                ]),
                1,
                "curated_reference",
                now_utc,
            ),
            (
                "Joshimath & Chamoli Corridor",
                30.5506,
                79.5660,
                "landslide",
                "Moderate",
                48.5,
                "Moderate Slope & Flash-Runoff Watch — Chamoli Corridor",
                "Previously logged Himalayan corridor warning archived for situational awareness; steep fractured gneiss slopes (33.5 deg) require continuous precipitation monitoring.",
                json.dumps([
                    "Terrain Slope: 33.5 deg",
                    "Elevation (DEM): 1890 m",
                ]),
                json.dumps([
                    "Inspect retaining walls and roadside drainage before wet spells.",
                ]),
                0,
                "curated_reference",
                now_utc,
            ),
        ]
        for item in initial_alerts:
            conn.execute(
                """
                INSERT INTO alerts (
                    location_name, latitude, longitude, disaster_type, risk_category,
                    risk_score, title, summary, contributing_factors, precautions,
                    is_active, is_official_government_alert, data_mode, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
                """,
                item,
            )


def list_alerts(active_only: Optional[bool] = None) -> AlertsResponse:
    with get_db() as conn:
        if active_only is True:
            rows = conn.execute("SELECT * FROM alerts WHERE is_active = 1 ORDER BY id DESC").fetchall()
        elif active_only is False:
            rows = conn.execute("SELECT * FROM alerts WHERE is_active = 0 ORDER BY id DESC").fetchall()
        else:
            rows = conn.execute("SELECT * FROM alerts ORDER BY is_active DESC, id DESC").fetchall()

        total_active = conn.execute("SELECT COUNT(*) FROM alerts WHERE is_active = 1").fetchone()[0]
        total_hist = conn.execute("SELECT COUNT(*) FROM alerts WHERE is_active = 0").fetchone()[0]

    items: List[AlertItem] = []
    for r in rows:
        items.append(
            AlertItem(
                id=r["id"],
                location_name=r["location_name"],
                latitude=r["latitude"],
                longitude=r["longitude"],
                disaster_type=r["disaster_type"],
                risk_category=r["risk_category"],
                risk_score=r["risk_score"],
                title=r["title"],
                summary=r["summary"],
                contributing_factors=json.loads(r["contributing_factors"]),
                precautions=json.loads(r["precautions"]),
                is_active=bool(r["is_active"]),
                is_official_government_alert=False,
                disclaimer=NON_GOV_DISCLAIMER,
                data_mode=r["data_mode"],
                created_at=r["created_at"],
            )
        )

    return AlertsResponse(
        total_active=total_active,
        total_historical=total_hist,
        disclaimer=NON_GOV_DISCLAIMER,
        alerts=items,
    )


def acknowledge_alert(alert_id: int) -> bool:
    with get_db() as conn:
        cur = conn.execute("UPDATE alerts SET is_active = 0 WHERE id = ?", (alert_id,))
        return cur.rowcount > 0
