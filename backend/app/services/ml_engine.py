"""Explainable Scikit-learn disaster prediction engine.

Modular architecture supporting primary hazards (flood, landslide, heavy_rainfall)
and extensible registration of future hazard models (cyclone, drought, wildfire, extreme_heat).
"""

from dataclasses import dataclass
from typing import Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.metrics import accuracy_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from app.schemas import ContributingFactor, RiskCategory, SingleDisasterPrediction

FEATURE_COLUMNS = [
    "rain_24h_mm",
    "rain_72h_forecast_mm",
    "humidity_pct",
    "pressure_hpa",
    "elevation_m",
    "slope_deg",
    "river_proximity_km",
    "drainage_index",
    "vegetation_ndvi",
    "hist_event_count",
]

FEATURE_LABELS = {
    "rain_24h_mm": ("Recent 24h Rainfall", "mm"),
    "rain_72h_forecast_mm": ("72h Forecast Rainfall", "mm"),
    "humidity_pct": ("Relative Humidity", "%"),
    "pressure_hpa": ("Surface Pressure", "hPa"),
    "elevation_m": ("Elevation (DEM)", "m"),
    "slope_deg": ("Terrain Slope", "deg"),
    "river_proximity_km": ("River Proximity", "km"),
    "drainage_index": ("Drainage Convergence", "idx"),
    "vegetation_ndvi": ("Vegetation Index (NDVI)", "ndvi"),
    "hist_event_count": ("Nearby Historical Events", "events"),
}

BASELINE_REFERENCE = {
    "rain_24h_mm": 12.0,
    "rain_72h_forecast_mm": 25.0,
    "humidity_pct": 62.0,
    "pressure_hpa": 1013.0,
    "elevation_m": 250.0,
    "slope_deg": 6.0,
    "river_proximity_km": 4.5,
    "drainage_index": 0.55,
    "vegetation_ndvi": 0.50,
    "hist_event_count": 0.0,
}

FUTURE_EXPANSION_MODULES = [
    "cyclone (planned: SST + wind shear + pressure drop)",
    "drought (planned: SPI + soil moisture anomaly + MODIS LST)",
    "wildfire (planned: dryness index + thermal anomalies + wind)",
    "extreme_heat (planned: heat index + wet-bulb threshold)",
    "storm_hazard (planned: CAPE + convective gusts)",
]


@dataclass
class HazardModelArtifact:
    disaster_type: str
    display_name: str
    algorithm_name: str
    estimator: object
    cv_roc_auc: float
    cv_accuracy: float
    feature_importances: Dict[str, float]


def _build_training_dataset(n_samples: int = 1200, random_state: int = 42) -> Tuple[pd.DataFrame, Dict[str, np.ndarray]]:
    """Construct a reproducible, hydro-meteorologically grounded synthetic training benchmark
    reflecting domain threshold relationships for preliminary prototype model calibration."""
    rng = np.random.default_rng(random_state)

    rain_24h = rng.gamma(shape=1.6, scale=28.0, size=n_samples).clip(0, 260)
    rain_72h = (rain_24h * rng.uniform(1.1, 2.4, size=n_samples) + rng.gamma(1.4, 22.0, size=n_samples)).clip(0, 520)
    humidity = rng.uniform(35.0, 99.0, size=n_samples)
    pressure = rng.normal(1009.0, 6.5, size=n_samples).clip(985.0, 1026.0)
    elevation = rng.exponential(scale=520.0, size=n_samples).clip(1.0, 3800.0)
    slope = rng.beta(1.5, 3.0, size=n_samples) * 44.0
    river_prox = rng.exponential(scale=2.6, size=n_samples).clip(0.1, 18.0)
    drainage = rng.uniform(0.35, 0.96, size=n_samples)
    ndvi = rng.uniform(0.15, 0.85, size=n_samples)
    hist_count = rng.poisson(lam=1.2, size=n_samples).clip(0, 6)

    df = pd.DataFrame(
        {
            "rain_24h_mm": rain_24h,
            "rain_72h_forecast_mm": rain_72h,
            "humidity_pct": humidity,
            "pressure_hpa": pressure,
            "elevation_m": elevation,
            "slope_deg": slope,
            "river_proximity_km": river_prox,
            "drainage_index": drainage,
            "vegetation_ndvi": ndvi,
            "hist_event_count": hist_count,
        }
    )

    # Physical hazard propensity logits + stochastic environmental variance
    flood_logit = (
        0.020 * rain_72h
        + 0.024 * rain_24h
        - 0.0022 * elevation
        - 0.48 * river_prox
        + 3.2 * drainage
        - 0.09 * slope
        + 0.42 * hist_count
        - 4.3
        + rng.normal(0, 0.65, size=n_samples)
    )
    landslide_logit = (
        0.017 * rain_72h
        + 0.022 * rain_24h
        + 0.14 * slope
        + 0.0005 * elevation
        - 1.9 * ndvi
        + 1.6 * drainage
        + 0.45 * hist_count
        - 5.1
        + rng.normal(0, 0.65, size=n_samples)
    )
    heavy_rain_logit = (
        0.028 * rain_72h
        + 0.036 * rain_24h
        + 0.045 * (humidity - 70.0)
        - 0.07 * (pressure - 1008.0)
        + 0.25 * hist_count
        - 4.4
        + rng.normal(0, 0.60, size=n_samples)
    )

    targets = {
        "flood": (1 / (1 + np.exp(-flood_logit)) > 0.5).astype(int),
        "landslide": (1 / (1 + np.exp(-landslide_logit)) > 0.5).astype(int),
        "heavy_rainfall": (1 / (1 + np.exp(-heavy_rain_logit)) > 0.5).astype(int),
    }
    return df, targets


class DisasterPredictionEngine:
    def __init__(self) -> None:
        self.models: Dict[str, HazardModelArtifact] = {}
        self.train_and_evaluate()

    def train_and_evaluate(self) -> None:
        X, targets = _build_training_dataset()
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

        specs = [
            (
                "flood",
                "Flood Risk",
                "Random Forest Classifier (Scikit-learn)",
                RandomForestClassifier(n_estimators=160, max_depth=8, min_samples_leaf=4, random_state=42),
            ),
            (
                "landslide",
                "Landslide Risk",
                "Random Forest Classifier (Scikit-learn)",
                RandomForestClassifier(n_estimators=160, max_depth=8, min_samples_leaf=4, random_state=42),
            ),
            (
                "heavy_rainfall",
                "Heavy Rainfall Hazard",
                "Gradient Boosting Classifier (Scikit-learn)",
                GradientBoostingClassifier(n_estimators=120, learning_rate=0.06, max_depth=3, random_state=42),
            ),
        ]

        for dtype, display_name, algo_name, clf in specs:
            y = targets[dtype]
            oof_probs = cross_val_predict(clf, X, y, cv=cv, method="predict_proba")[:, 1]
            oof_preds = (oof_probs >= 0.5).astype(int)
            auc = round(float(roc_auc_score(y, oof_probs)), 3)
            acc = round(float(accuracy_score(y, oof_preds)), 3)

            clf.fit(X, y)
            importances = {
                col: round(float(imp), 4)
                for col, imp in zip(FEATURE_COLUMNS, clf.feature_importances_)
            }
            self.models[dtype] = HazardModelArtifact(
                disaster_type=dtype,
                display_name=display_name,
                algorithm_name=algo_name,
                estimator=clf,
                cv_roc_auc=auc,
                cv_accuracy=acc,
                feature_importances=importances,
            )

    def loaded_status(self) -> Dict[str, bool]:
        return {k: True for k in self.models}

    def evaluation_summary(self) -> Dict[str, dict]:
        return {
            k: {
                "algorithm": v.algorithm_name,
                "cv_roc_auc": v.cv_roc_auc,
                "cv_accuracy": v.cv_accuracy,
                "validation_method": "5-fold Stratified Cross-Validation (Prototype Benchmark)",
            }
            for k, v in self.models.items()
        }

    @staticmethod
    def score_to_category(score: float) -> RiskCategory:
        if score >= 75.0:
            return "Critical"
        if score >= 52.0:
            return "High"
        if score >= 28.0:
            return "Moderate"
        return "Low"

    @staticmethod
    def _precautions(disaster_type: str, category: RiskCategory) -> List[str]:
        if disaster_type == "landslide":
            if category in ("Critical", "High"):
                return [
                    "Avoid travel on steep hill roads and escarpment cuts during intense rainfall.",
                    "Inspect uphill slopes for fresh tension cracks, leaning trees, or muddy seepage.",
                    "Prepare for precautionary relocation to designated community shelters if IMD/NDMA issues red/orange alerts.",
                    "Keep drainage channels clear of debris around hillside foundations.",
                ]
            return [
                "Monitor local rainfall advisories and avoid destabilized slope cuts during wet spells.",
                "Maintain hillside retaining walls and surface runoff drains.",
            ]
        if disaster_type == "flood":
            if category in ("Critical", "High"):
                return [
                    "Move valuables, electrical equipment, and livestock to higher floors or elevated ground.",
                    "Avoid crossing flooded roads, bridges, or fast-flowing drainage channels.",
                    "Follow Central Water Commission (CWC) river gauge updates and local disaster authority evacuation orders.",
                    "Keep emergency go-bag ready (drinking water, power bank, medications, torch).",
                ]
            return [
                "Keep storm drains and local culverts clear of solid waste.",
                "Monitor 72-hour river basin rainfall forecasts and tidal/reservoir releases.",
            ]
        # heavy_rainfall
        if category in ("Critical", "High"):
            return [
                "Minimize non-essential outdoor movement during peak convective downpours.",
                "Stay clear of underpasses, waterlogged streets, and exposed electrical poles.",
                "Ensure backup lighting and communication readiness for localized power outages.",
            ]
        return [
            "Track short-range radar and IMD/local meteorological bulletins for sudden convective intensification.",
            "Verify roof drainage and basement sump protection.",
        ]

    def predict(
        self,
        features: Dict[str, float],
        location_name: str,
        historical_titles: List[str],
        disaster_types: List[str] | None = None,
    ) -> List[SingleDisasterPrediction]:
        requested = disaster_types or ["flood", "landslide", "heavy_rainfall"]
        row_df = pd.DataFrame([{col: float(features[col]) for col in FEATURE_COLUMNS}])
        results: List[SingleDisasterPrediction] = []

        for dtype in requested:
            artifact = self.models.get(dtype)
            if not artifact:
                continue

            prob = float(artifact.estimator.predict_proba(row_df)[0][1])
            risk_score = round(prob * 100.0, 1)
            category = self.score_to_category(risk_score)

            # Local single-feature perturbation analysis relative to neutral baseline
            deltas = []
            for col in FEATURE_COLUMNS:
                perturbed = row_df.copy()
                perturbed[col] = BASELINE_REFERENCE[col]
                base_prob = float(artifact.estimator.predict_proba(perturbed)[0][1])
                delta_pct = (prob - base_prob) * 100.0
                # Combine local sensitivity with global feature importance so non-zero drivers surface clearly
                weighted = delta_pct * (0.65 + artifact.feature_importances.get(col, 0.05) * 2.0)
                deltas.append((col, weighted))

            abs_sum = sum(abs(d[1]) for d in deltas) or 1.0
            factors: List[ContributingFactor] = []
            for col, w in sorted(deltas, key=lambda x: abs(x[1]), reverse=True)[:6]:
                label, unit = FEATURE_LABELS[col]
                val = features[col]
                val_str = f"{val:.1f} {unit}" if unit not in ("events", "idx", "ndvi") else (f"{int(val)} {unit}" if unit == "events" else f"{val:.2f}")
                contrib_norm = round((abs(w) / abs_sum) * 100.0, 1)
                direction = "increases_risk" if w > 1.2 else ("mitigates_risk" if w < -1.2 else "neutral")
                factors.append(
                    ContributingFactor(
                        feature=col,
                        label=label,
                        value_display=val_str,
                        contribution_pct=contrib_norm,
                        direction=direction,
                    )
                )

            # Build plain-English explainability narrative
            top_risk_drivers = [f.label.lower() for f in factors if f.direction == "increases_risk"][:3]
            if category in ("Critical", "High") and top_risk_drivers:
                explanation = (
                    f"{category} {artifact.display_name.lower()} estimated ({risk_score:.1f}/100) for {location_name} "
                    f"because the location exhibits elevated {', '.join(top_risk_drivers)}."
                )
            elif top_risk_drivers:
                explanation = (
                    f"{category} {artifact.display_name.lower()} estimated ({risk_score:.1f}/100) for {location_name}; "
                    f"primary active drivers are {', '.join(top_risk_drivers)}."
                )
            else:
                explanation = (
                    f"{category} {artifact.display_name.lower()} estimated ({risk_score:.1f}/100) for {location_name}; "
                    "current weather and terrain parameters do not indicate acute hazard escalation."
                )

            weather_triggers = [
                f"24h observed rainfall: {features['rain_24h_mm']:.1f} mm; 72h forecast: {features['rain_72h_forecast_mm']:.1f} mm",
                f"Atmospheric humidity: {features['humidity_pct']:.0f}%, Surface pressure: {features['pressure_hpa']:.0f} hPa",
            ]
            geo_factors = [
                f"Elevation: {features['elevation_m']:.0f} m ASL, Terrain slope: {features['slope_deg']:.1f} deg",
                f"River proximity: {features['river_proximity_km']:.1f} km, Drainage index: {features['drainage_index']:.2f}, NDVI: {features['vegetation_ndvi']:.2f}",
            ]
            hist_evidence = (
                historical_titles[:4]
                if historical_titles
                else ["No nearby documented disasters in prototype catalog within search radius."]
            )

            results.append(
                SingleDisasterPrediction(
                    disaster_type=dtype,
                    display_name=artifact.display_name,
                    risk_category=category,
                    risk_score=risk_score,
                    calibrated_probability=round(prob, 3),
                    model_algorithm=artifact.algorithm_name,
                    model_cv_roc_auc=artifact.cv_roc_auc,
                    is_preliminary_demo_model=True,
                    explanation=explanation,
                    contributing_factors=factors,
                    historical_evidence=hist_evidence,
                    weather_triggers=weather_triggers,
                    geographical_factors=geo_factors,
                    recommended_precautions=self._precautions(dtype, category),
                )
            )

        return results


prediction_engine = DisasterPredictionEngine()
