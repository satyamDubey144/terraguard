"""Pydantic schemas with strict validation and data provenance metadata."""

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

RiskCategory = Literal["Low", "Moderate", "High", "Critical"]
DataMode = Literal["live_api", "curated_reference", "simulated_demo"]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    database: str
    ml_models_loaded: Dict[str, bool]
    ml_evaluation: Dict[str, dict]
    weather_provider: str
    timestamp_utc: str


class ForecastDay(BaseModel):
    date: str
    temp_max_c: float
    temp_min_c: float
    precipitation_mm: float
    precipitation_prob_pct: Optional[float] = None
    wind_speed_max_kmh: float
    condition: str


class WeatherResponse(BaseModel):
    latitude: float
    longitude: float
    location_name: Optional[str] = None
    temperature_c: float
    humidity_pct: float
    rainfall_1h_mm: float
    rainfall_24h_mm: float
    rainfall_72h_forecast_mm: float
    wind_speed_kmh: float
    pressure_hpa: float
    weather_condition: str
    weather_pattern_alert: str
    historical_rainfall_comparison: str
    forecast_7d: List[ForecastDay]
    last_updated_utc: str
    source: str
    data_mode: DataMode


class HistoricalDisasterRecord(BaseModel):
    id: int
    event_title: str
    disaster_type: str
    location_name: str
    region: str
    country: str
    latitude: float
    longitude: float
    event_date: str
    severity: str
    rainfall_mm_72h: Optional[float] = None
    fatalities_reported: Optional[int] = None
    affected_population_note: Optional[str] = None
    damage_record: str
    data_source: str
    source_url: str
    distance_km: Optional[float] = None


class HistoryResponse(BaseModel):
    query_latitude: Optional[float] = None
    query_longitude: Optional[float] = None
    radius_km: float
    total_records: int
    frequently_affected_summary: str
    pattern_comparison: str
    records: List[HistoricalDisasterRecord]
    source_note: str


class SatelliteObservationComparison(BaseModel):
    period_label: str
    acquisition_window: str
    sensor: str
    ndvi_vegetation_index: float
    ndwi_water_index: float
    land_cover_note: str
    is_live_imagery: bool = False


class SatelliteResponse(BaseModel):
    latitude: float
    longitude: float
    elevation_m: float
    elevation_source: str
    slope_deg: float
    river_proximity_km: float
    drainage_density_index: float
    vegetation_ndvi: float
    terrain_type: str
    land_cover: str
    soil_permeability: str
    flood_susceptibility_factors: List[str]
    landslide_susceptibility_factors: List[str]
    imagery_comparison: List[SatelliteObservationComparison]
    observation_cadence_note: str
    data_mode: DataMode


class LocationDetailsResponse(BaseModel):
    location_name: str
    region: str
    country: str
    latitude: float
    longitude: float
    is_monitored_station: bool
    elevation_m: float
    terrain_type: str
    slope_deg: float
    river_proximity_km: float
    land_cover: str
    nearby_historical_count: int
    historical_records: List[HistoricalDisasterRecord]
    weather: WeatherResponse
    satellite_summary: SatelliteResponse


class PredictRequest(BaseModel):
    latitude: float = Field(..., ge=-90.0, le=90.0)
    longitude: float = Field(..., ge=-180.0, le=180.0)
    location_name: Optional[str] = None
    disaster_types: Optional[List[str]] = None  # defaults to ["flood", "landslide", "heavy_rainfall"]


class ContributingFactor(BaseModel):
    feature: str
    label: str
    value_display: str
    contribution_pct: float
    direction: Literal["increases_risk", "mitigates_risk", "neutral"]


class SingleDisasterPrediction(BaseModel):
    disaster_type: str
    display_name: str
    risk_category: RiskCategory
    risk_score: float = Field(..., ge=0.0, le=100.0)
    calibrated_probability: float = Field(..., ge=0.0, le=1.0)
    model_algorithm: str
    model_cv_roc_auc: float
    is_preliminary_demo_model: bool = True
    explanation: str
    contributing_factors: List[ContributingFactor]
    historical_evidence: List[str]
    weather_triggers: List[str]
    geographical_factors: List[str]
    recommended_precautions: List[str]


class PredictResponse(BaseModel):
    location_name: str
    latitude: float
    longitude: float
    generated_at_utc: str
    overall_risk_category: RiskCategory
    overall_risk_score: float
    data_mode: DataMode
    scientific_disclaimer: str
    uncertainty_note: str
    predictions: List[SingleDisasterPrediction]
    generated_alert_id: Optional[int] = None
    future_modules_supported: List[str]


class RiskMapZone(BaseModel):
    id: int
    name: str
    region: str
    latitude: float
    longitude: float
    primary_hazard: str
    flood_risk_score: float
    landslide_risk_score: float
    heavy_rainfall_risk_score: float
    overall_risk_category: RiskCategory
    historical_event_count: int
    elevation_m: float
    slope_deg: float
    data_mode: DataMode


class RiskMapResponse(BaseModel):
    generated_at_utc: str
    total_zones: int
    high_or_critical_count: int
    moderate_count: int
    low_count: int
    zones: List[RiskMapZone]


class AlertItem(BaseModel):
    id: int
    location_name: str
    latitude: float
    longitude: float
    disaster_type: str
    risk_category: RiskCategory
    risk_score: float
    title: str
    summary: str
    contributing_factors: List[str]
    precautions: List[str]
    is_active: bool
    is_official_government_alert: bool = False
    disclaimer: str
    data_mode: DataMode
    created_at: str


class AlertsResponse(BaseModel):
    total_active: int
    total_historical: int
    disclaimer: str
    alerts: List[AlertItem]


class ReportResponse(BaseModel):
    report_id: str
    generated_at_utc: str
    location_info: dict
    geographical_characteristics: dict
    historical_disaster_records: List[HistoricalDisasterRecord]
    current_weather_conditions: dict
    upcoming_weather_forecasts: List[ForecastDay]
    satellite_derived_information: dict
    ai_risk_assessment: PredictResponse
    main_contributing_factors: List[ContributingFactor]
    safety_recommendations: List[str]
    data_provenance_and_disclaimer: str
