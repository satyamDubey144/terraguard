"""Real-time weather and 7-day forecast intelligence service."""

from datetime import datetime, timedelta, timezone
import hashlib
import math
import time
from typing import Dict, Optional, Tuple

import httpx

from app.config import settings
from app.schemas import ForecastDay, WeatherResponse

_WEATHER_CACHE: Dict[str, Tuple[float, WeatherResponse]] = {}
_CACHE_TTL_SEC = 300.0

WMO_CODE_MAP = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    61: "Slight Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    71: "Slight Snowfall",
    73: "Moderate Snowfall",
    75: "Heavy Snowfall",
    80: "Slight Rain Showers",
    81: "Moderate Rain Showers",
    82: "Violent Rain Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Slight Hail",
    99: "Thunderstorm with Heavy Hail",
}


def _classify_weather_pattern(rain_1h: float, rain_24h: float, rain_72h_forecast: float, wind_kmh: float) -> str:
    if rain_72h_forecast >= 150 or rain_24h >= 115 or rain_1h >= 30:
        return "Extreme Precipitation Pattern: Multi-day intense rainfall exceeds saturation thresholds for vulnerable basins and steep slopes."
    if rain_72h_forecast >= 75 or rain_24h >= 55 or rain_1h >= 15:
        return "Elevated Rainfall Pattern: Sustained moderate-to-heavy rain forecast; monitor drainage capacity and hillslope stability."
    if wind_kmh >= 55:
        return "Strong Surface Winds: Elevated convective or frontal wind gusts detected."
    if rain_72h_forecast >= 25:
        return "Moderate Wet Spell: Intermittent rainfall expected over the next 72 hours."
    return "Stable Synoptic Conditions: No immediate extreme rainfall anomaly detected in short-range forecast."


def _historical_comparison_note(rain_24h: float, rain_72h_forecast: float, lat: float) -> str:
    # Approximate climatological 72h monsoon/wet-season reference band by latitude band
    baseline_72h = 42.0 if abs(lat) < 25 else 28.0
    ratio = rain_72h_forecast / max(baseline_72h, 1.0)
    if ratio >= 2.5:
        return f"Forecast 72h rainfall ({rain_72h_forecast:.1f} mm) is {ratio:.1f}x the typical regional wet-period 72h baseline (~{baseline_72h:.0f} mm)."
    if ratio >= 1.2:
        return f"Forecast 72h rainfall ({rain_72h_forecast:.1f} mm) is moderately above seasonal 72h reference (~{baseline_72h:.0f} mm)."
    return f"Current & forecast rainfall ({rain_24h:.1f} mm / 24h, {rain_72h_forecast:.1f} mm / 72h) remains within or below typical 72h regional baseline (~{baseline_72h:.0f} mm)."


async def _fetch_open_meteo(lat: float, lon: float, location_name: Optional[str], timeout_sec: float = 6.0) -> WeatherResponse:
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,surface_pressure,wind_speed_10m",
        "hourly": "precipitation",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
        "forecast_days": 7,
        "past_days": 1,
        "timezone": "UTC",
    }
    async with httpx.AsyncClient(timeout=timeout_sec) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()

    current = data.get("current", {})
    hourly = data.get("hourly", {})
    daily = data.get("daily", {})

    temp_c = float(current.get("temperature_2m", 24.0))
    humidity = float(current.get("relative_humidity_2m", 70.0))
    rain_1h = float(current.get("rain", current.get("precipitation", 0.0)) or 0.0)
    wind_kmh = float(current.get("wind_speed_10m", 10.0))
    pressure_hpa = float(current.get("surface_pressure", 1010.0))
    wmo_code = int(current.get("weather_code", 0))
    condition = WMO_CODE_MAP.get(wmo_code, "Variable Conditions")

    hourly_times = hourly.get("time", [])
    hourly_precip = hourly.get("precipitation", [])
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:00")
    # Locate approximate current index in hourly array
    idx = 24
    for i, t in enumerate(hourly_times):
        if t >= now_iso:
            idx = i
            break
    past_24 = [float(x or 0.0) for x in hourly_precip[max(0, idx - 24) : idx]]
    next_72 = [float(x or 0.0) for x in hourly_precip[idx : idx + 72]]
    rain_24h = round(sum(past_24), 1)
    rain_72h_fc = round(sum(next_72), 1)

    dates = daily.get("time", [])
    tmax = daily.get("temperature_2m_max", [])
    tmin = daily.get("temperature_2m_min", [])
    psum = daily.get("precipitation_sum", [])
    pprob = daily.get("precipitation_probability_max", [])
    wmax = daily.get("wind_speed_10m_max", [])
    wcodes = daily.get("weather_code", [])

    # Skip yesterday (past_days=1 -> index 0 is yesterday) if 8 days returned
    start_idx = 1 if len(dates) > 7 else 0
    forecast_days = []
    for i in range(start_idx, min(len(dates), start_idx + 7)):
        code = int(wcodes[i]) if i < len(wcodes) and wcodes[i] is not None else 0
        forecast_days.append(
            ForecastDay(
                date=dates[i],
                temp_max_c=round(float(tmax[i]), 1) if i < len(tmax) else temp_c,
                temp_min_c=round(float(tmin[i]), 1) if i < len(tmin) else temp_c - 5,
                precipitation_mm=round(float(psum[i] or 0.0), 1) if i < len(psum) else 0.0,
                precipitation_prob_pct=float(pprob[i]) if i < len(pprob) and pprob[i] is not None else None,
                wind_speed_max_kmh=round(float(wmax[i] or 0.0), 1) if i < len(wmax) else wind_kmh,
                condition=WMO_CODE_MAP.get(code, "Variable"),
            )
        )

    return WeatherResponse(
        latitude=lat,
        longitude=lon,
        location_name=location_name,
        temperature_c=round(temp_c, 1),
        humidity_pct=round(humidity, 1),
        rainfall_1h_mm=round(rain_1h, 1),
        rainfall_24h_mm=rain_24h,
        rainfall_72h_forecast_mm=rain_72h_fc,
        wind_speed_kmh=round(wind_kmh, 1),
        pressure_hpa=round(pressure_hpa, 1),
        weather_condition=condition,
        weather_pattern_alert=_classify_weather_pattern(rain_1h, rain_24h, rain_72h_fc, wind_kmh),
        historical_rainfall_comparison=_historical_comparison_note(rain_24h, rain_72h_fc, lat),
        forecast_7d=forecast_days,
        last_updated_utc=datetime.now(timezone.utc).isoformat(),
        source="Open-Meteo Live Meteorological Forecast API (ECMWF/GFS blend)",
        data_mode="live_api",
    )


async def _fetch_openweathermap(lat: float, lon: float, location_name: Optional[str]) -> WeatherResponse:
    key = settings.openweathermap_api_key
    async with httpx.AsyncClient(timeout=8.0) as client:
        cur_resp = await client.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params={"lat": lat, "lon": lon, "appid": key, "units": "metric"},
        )
        cur_resp.raise_for_status()
        cur = cur_resp.json()

        fc_resp = await client.get(
            "https://api.openweathermap.org/data/2.5/forecast",
            params={"lat": lat, "lon": lon, "appid": key, "units": "metric"},
        )
        fc_resp.raise_for_status()
        fc = fc_resp.json()

    rain_1h = float(cur.get("rain", {}).get("1h", 0.0))
    temp_c = float(cur["main"]["temp"])
    humidity = float(cur["main"]["humidity"])
    pressure_hpa = float(cur["main"]["pressure"])
    wind_kmh = round(float(cur["wind"]["speed"]) * 3.6, 1)
    condition = cur["weather"][0]["description"].title() if cur.get("weather") else "Variable"

    fc_list = fc.get("list", [])
    next_72_rain = sum(float(item.get("rain", {}).get("3h", 0.0)) for item in fc_list[:24])
    rain_24h = round(rain_1h * 6.0, 1)

    daily_agg = {}
    for item in fc_list:
        day = item["dt_txt"][:10]
        bucket = daily_agg.setdefault(
            day,
            {"tmax": -99.0, "tmin": 99.0, "rain": 0.0, "wind": 0.0, "cond": "Variable", "pops": []},
        )
        bucket["tmax"] = max(bucket["tmax"], float(item["main"]["temp_max"]))
        bucket["tmin"] = min(bucket["tmin"], float(item["main"]["temp_min"]))
        bucket["rain"] += float(item.get("rain", {}).get("3h", 0.0))
        bucket["wind"] = max(bucket["wind"], float(item["wind"]["speed"]) * 3.6)
        bucket["pops"].append(float(item.get("pop", 0.0)) * 100.0)
        if item.get("weather"):
            bucket["cond"] = item["weather"][0]["description"].title()

    forecast_days = [
        ForecastDay(
            date=d,
            temp_max_c=round(v["tmax"], 1),
            temp_min_c=round(v["tmin"], 1),
            precipitation_mm=round(v["rain"], 1),
            precipitation_prob_pct=round(max(v["pops"]), 0) if v["pops"] else None,
            wind_speed_max_kmh=round(v["wind"], 1),
            condition=v["cond"],
        )
        for d, v in sorted(daily_agg.items())[:7]
    ]

    return WeatherResponse(
        latitude=lat,
        longitude=lon,
        location_name=location_name or cur.get("name"),
        temperature_c=round(temp_c, 1),
        humidity_pct=round(humidity, 1),
        rainfall_1h_mm=round(rain_1h, 1),
        rainfall_24h_mm=rain_24h,
        rainfall_72h_forecast_mm=round(next_72_rain, 1),
        wind_speed_kmh=wind_kmh,
        pressure_hpa=round(pressure_hpa, 1),
        weather_condition=condition,
        weather_pattern_alert=_classify_weather_pattern(rain_1h, rain_24h, next_72_rain, wind_kmh),
        historical_rainfall_comparison=_historical_comparison_note(rain_24h, next_72_rain, lat),
        forecast_7d=forecast_days,
        last_updated_utc=datetime.now(timezone.utc).isoformat(),
        source="OpenWeatherMap Live API",
        data_mode="live_api",
    )


def _simulated_weather_fallback(lat: float, lon: float, location_name: Optional[str]) -> WeatherResponse:
    """Deterministic offline demonstration fallback when external weather APIs are unreachable."""
    seed_bytes = hashlib.sha256(f"{lat:.2f}:{lon:.2f}".encode("utf-8")).digest()
    factor = seed_bytes[0] / 255.0
    tropical_factor = max(0.2, 1.0 - abs(lat) / 60.0)

    temp_c = round(14.0 + 18.0 * tropical_factor - (abs(lat) > 28) * 6.0 + factor * 4.0, 1)
    humidity = round(58.0 + factor * 34.0, 1)
    rain_1h = round(factor * 14.0, 1)
    rain_24h = round(12.0 + factor * 65.0, 1)
    rain_72h = round(28.0 + factor * 135.0, 1)
    wind_kmh = round(9.0 + (seed_bytes[1] / 255.0) * 28.0, 1)
    pressure_hpa = round(1004.0 + (1.0 - factor) * 14.0, 1)

    today = datetime.now(timezone.utc).date()
    forecast_days = []
    for d_off in range(7):
        wave = 0.5 + 0.5 * math.sin((d_off + factor * 6.0) * 0.9)
        day_rain = round((rain_72h / 3.0) * (0.4 + 0.8 * wave) if d_off < 3 else 6.0 + 22.0 * wave, 1)
        forecast_days.append(
            ForecastDay(
                date=(today + timedelta(days=d_off)).isoformat(),
                temp_max_c=round(temp_c + 2.5 - wave * 1.5, 1),
                temp_min_c=round(temp_c - 5.5 - wave, 1),
                precipitation_mm=day_rain,
                precipitation_prob_pct=round(min(95.0, 30.0 + wave * 60.0), 0),
                wind_speed_max_kmh=round(wind_kmh + wave * 12.0, 1),
                condition="Heavy Rain (Simulated Demo)" if day_rain > 35 else ("Moderate Rain (Simulated Demo)" if day_rain > 12 else "Partly Cloudy (Simulated Demo)"),
            )
        )

    return WeatherResponse(
        latitude=lat,
        longitude=lon,
        location_name=location_name,
        temperature_c=temp_c,
        humidity_pct=humidity,
        rainfall_1h_mm=rain_1h,
        rainfall_24h_mm=rain_24h,
        rainfall_72h_forecast_mm=rain_72h,
        wind_speed_kmh=wind_kmh,
        pressure_hpa=pressure_hpa,
        weather_condition="Simulated Monsoon/Convective Demonstration Profile",
        weather_pattern_alert=_classify_weather_pattern(rain_1h, rain_24h, rain_72h, wind_kmh),
        historical_rainfall_comparison=_historical_comparison_note(rain_24h, rain_72h, lat),
        forecast_7d=forecast_days,
        last_updated_utc=datetime.now(timezone.utc).isoformat(),
        source="TerraGuard Offline Demonstration Mode (External weather API unreachable)",
        data_mode="simulated_demo",
    )


async def get_weather_for_coordinates(
    lat: float,
    lon: float,
    location_name: Optional[str] = None,
    timeout_sec: float = 6.0,
) -> WeatherResponse:
    cache_key = f"{lat:.2f}:{lon:.2f}"
    now_ts = time.monotonic()
    cached = _WEATHER_CACHE.get(cache_key)
    if cached and (now_ts - cached[0]) < _CACHE_TTL_SEC:
        res = cached[1]
        if location_name and not res.location_name:
            return res.model_copy(update={"location_name": location_name})
        return res

    provider = settings.weather_provider.lower().strip()
    try:
        if provider == "openweathermap" and settings.openweathermap_api_key:
            res = await _fetch_openweathermap(lat, lon, location_name)
        else:
            res = await _fetch_open_meteo(lat, lon, location_name, timeout_sec=timeout_sec)
    except Exception:
        res = _simulated_weather_fallback(lat, lon, location_name)

    _WEATHER_CACHE[cache_key] = (now_ts, res)
    return res
