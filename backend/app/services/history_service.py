"""Historical disaster intelligence and spatial matching service."""

from typing import List, Optional
from app.database import get_db, haversine_km
from app.schemas import HistoricalDisasterRecord, HistoryResponse


def query_historical_disasters(
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    radius_km: float = 150.0,
    disaster_type: Optional[str] = None,
    current_rain_72h_forecast_mm: Optional[float] = None,
) -> HistoryResponse:
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM historical_disasters ORDER BY event_date DESC").fetchall()

    matched: List[HistoricalDisasterRecord] = []
    for row in rows:
        item = dict(row)
        if disaster_type and disaster_type != "all" and item["disaster_type"] != disaster_type:
            continue
        dist = None
        if lat is not None and lon is not None:
            dist = round(haversine_km(lat, lon, item["latitude"], item["longitude"]), 1)
            if dist > radius_km:
                continue
        matched.append(
            HistoricalDisasterRecord(
                id=item["id"],
                event_title=item["event_title"],
                disaster_type=item["disaster_type"],
                location_name=item["location_name"],
                region=item["region"],
                country=item["country"],
                latitude=item["latitude"],
                longitude=item["longitude"],
                event_date=item["event_date"],
                severity=item["severity"],
                rainfall_mm_72h=item["rainfall_mm_72h"],
                fatalities_reported=item["fatalities_reported"],
                affected_population_note=item["affected_population_note"],
                damage_record=item["damage_record"],
                data_source=item["data_source"],
                source_url=item["source_url"],
                distance_km=dist,
            )
        )

    if lat is not None and lon is not None:
        matched.sort(key=lambda r: (r.distance_km if r.distance_km is not None else 9999.0))

    total = len(matched)
    if total == 0:
        freq_summary = (
            f"No curated disaster records found within {radius_km:.0f} km of ({lat:.2f}, {lon:.2f}). "
            "Absence of records in the prototype catalog does not imply zero hazard."
            if lat is not None and lon is not None
            else "No records matched the selected filter criteria."
        )
        pattern_comp = "Insufficient local historical events in database for direct rainfall-trigger comparison."
    else:
        types = {}
        rain_triggers = []
        for rec in matched:
            types[rec.disaster_type] = types.get(rec.disaster_type, 0) + 1
            if rec.rainfall_mm_72h:
                rain_triggers.append(rec.rainfall_mm_72h)
        dominant = max(types.items(), key=lambda kv: kv[1])[0].replace("_", " ")
        freq_summary = (
            f"{total} documented historical disaster(s) matched"
            + (f" within {radius_km:.0f} km" if lat is not None else "")
            + f"; predominant hazard type: {dominant}."
        )
        if rain_triggers and current_rain_72h_forecast_mm is not None:
            avg_hist_rain = sum(rain_triggers) / len(rain_triggers)
            pct = (current_rain_72h_forecast_mm / max(avg_hist_rain, 1.0)) * 100.0
            pattern_comp = (
                f"Documented regional disasters averaged {avg_hist_rain:.0f} mm / 72h rainfall; "
                f"current 72h forecast ({current_rain_72h_forecast_mm:.1f} mm) is {pct:.0f}% of historical event trigger mean."
            )
        elif rain_triggers:
            avg_hist_rain = sum(rain_triggers) / len(rain_triggers)
            pattern_comp = f"Matched historical events had a mean 72h precipitation trigger of {avg_hist_rain:.0f} mm (range {min(rain_triggers):.0f}-{max(rain_triggers):.0f} mm)."
        else:
            pattern_comp = "Matched records include non-pluvial or geological triggers (e.g., GLOF / rock-ice avalanche)."

    return HistoryResponse(
        query_latitude=lat,
        query_longitude=lon,
        radius_km=radius_km,
        total_records=total,
        frequently_affected_summary=freq_summary,
        pattern_comparison=pattern_comp,
        records=matched,
        source_note="Curated from NDMA, IMD, GSI, CWC, NRSC (ISRO), EM-DAT, and NASA Earth Observatory public reports.",
    )
