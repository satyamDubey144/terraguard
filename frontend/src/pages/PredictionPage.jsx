import React, { useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  CloudRain,
  History,
  Mountain,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { DataModeBadge, RiskBadge } from '../components/RiskBadge';

export function PredictionPage({
  zones = [],
  selectedLocation,
  selectedCoord,
  predictionData,
  predicting,
  onSelectLocation,
  onRunPrediction,
  onNavigate,
}) {
  const [customLat, setCustomLat] = useState(selectedCoord?.lat ?? 11.5515);
  const [customLon, setCustomLon] = useState(selectedCoord?.lon ?? 76.1328);

  const handleRunCustom = (e) => {
    e.preventDefault();
    const latNum = parseFloat(customLat);
    const lonNum = parseFloat(customLon);
    if (!Number.isNaN(latNum) && !Number.isNaN(lonNum)) {
      onSelectLocation(latNum, lonNum);
      onRunPrediction(latNum, lonNum);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Scientific Disclaimer */}
      <div className="disclaimer-banner">
        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Explainable Preliminary AI Model:</strong> Risk scores are produced by Scikit-learn Random Forest &
          Gradient Boosting classifiers trained on curated hydro-meteorological and terrain benchmark features. They are
          <strong> preliminary decision-support estimates</strong>, not scientifically validated national forecasts.
        </div>
      </div>

      {/* Location Selector & Run Bar */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">
            <BrainCircuit size={18} color="#22d3ee" /> AI Disaster Prediction Workbench
          </h3>
          {predictionData && <DataModeBadge mode={predictionData.data_mode} />}
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ flex: '1 1 250px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>
              Quick-Select Monitored Station
            </label>
            <select
              className="select"
              value={`${selectedCoord?.lat?.toFixed(4)},${selectedCoord?.lon?.toFixed(4)}`}
              onChange={(e) => {
                const [la, lo] = e.target.value.split(',').map(Number);
                const z = zones.find((item) => Math.abs(item.latitude - la) < 0.01 && Math.abs(item.longitude - lo) < 0.01);
                setCustomLat(la);
                setCustomLon(lo);
                onSelectLocation(la, lo, z?.name);
              }}
            >
              {zones.map((z) => (
                <option key={z.id} value={`${z.latitude.toFixed(4)},${z.longitude.toFixed(4)}`}>
                  {z.name} ({z.region}) — {z.overall_risk_category}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleRunCustom} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Latitude</label>
              <input className="input mono" style={{ width: 120 }} value={customLat} onChange={(e) => setCustomLat(e.target.value)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Longitude</label>
              <input className="input mono" style={{ width: 120 }} value={customLon} onChange={(e) => setCustomLon(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={predicting}>
              <Play size={15} /> {predicting ? 'Analyzing...' : 'Run AI Assessment'}
            </button>
          </form>

          {selectedLocation && (
            <button className="btn btn-secondary" onClick={() => onNavigate('reports')}>
              Generate Full Report
            </button>
          )}
        </div>
      </div>

      {/* Input Evidence Summary (Location + Weather + Terrain + History) */}
      {selectedLocation && (
        <div className="grid-3">
          <div className="panel">
            <div className="panel-title" style={{ fontSize: '0.9rem', marginBottom: 10 }}>
              <Mountain size={16} color="#22d3ee" /> Geographical Characteristics
            </div>
            <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 5, color: '#cbd5e1' }}>
              <div>Location: <strong>{selectedLocation.location_name}</strong></div>
              <div>Elevation (DEM): <strong>{selectedLocation.elevation_m} m</strong></div>
              <div>Slope: <strong>{selectedLocation.slope_deg}°</strong> · River Dist: <strong>{selectedLocation.river_proximity_km} km</strong></div>
              <div>Terrain: {selectedLocation.terrain_type}</div>
              <div>Soil: {selectedLocation.satellite_summary.soil_permeability}</div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-title" style={{ fontSize: '0.9rem', marginBottom: 10 }}>
              <CloudRain size={16} color="#38bdf8" /> Meteorological Inputs
            </div>
            <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 5, color: '#cbd5e1' }}>
              <div>Condition: <strong>{selectedLocation.weather.weather_condition}</strong></div>
              <div>Temp: <strong>{selectedLocation.weather.temperature_c}°C</strong> · Humidity: <strong>{selectedLocation.weather.humidity_pct}%</strong></div>
              <div>24h Rainfall: <strong>{selectedLocation.weather.rainfall_24h_mm} mm</strong></div>
              <div>72h Forecast Rainfall: <strong style={{ color: '#22d3ee' }}>{selectedLocation.weather.rainfall_72h_forecast_mm} mm</strong></div>
              <div>Pressure: {selectedLocation.weather.pressure_hpa} hPa · Wind: {selectedLocation.weather.wind_speed_kmh} km/h</div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-title" style={{ fontSize: '0.9rem', marginBottom: 10 }}>
              <History size={16} color="#fb923c" /> Historical Evidence ({selectedLocation.nearby_historical_count})
            </div>
            {selectedLocation.historical_records.length > 0 ? (
              <ul style={{ margin: 0, paddingLeft: 16, fontSize: '0.79rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                {selectedLocation.historical_records.slice(0, 4).map((ev) => (
                  <li key={ev.id}>
                    <strong>{ev.event_date}</strong>: {ev.event_title} ({ev.severity}, {ev.distance_km} km)
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                No curated disaster records within 150 km. Model relies primarily on live weather and DEM terrain features.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Prediction Results Cards */}
      {predictionData ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
              Explainable Hazard Predictions — {predictionData.location_name}
            </h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Overall Assessment:</span>
              <RiskBadge category={predictionData.overall_risk_category} score={predictionData.overall_risk_score} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {predictionData.predictions.map((pred) => (
              <div key={pred.disaster_type} className="panel">
                <div className="panel-header">
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>{pred.display_name}</h4>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      {pred.model_algorithm} · 5-Fold CV ROC-AUC: <strong>{pred.model_cv_roc_auc}</strong> · Probability: <strong>{(pred.calibrated_probability * 100).toFixed(1)}%</strong>
                    </div>
                  </div>
                  <RiskBadge category={pred.risk_category} score={pred.risk_score} />
                </div>

                {/* Plain-English Explainability */}
                <div style={{ background: 'rgba(14, 165, 233, 0.08)', border: '1px solid rgba(56, 189, 248, 0.25)', borderRadius: 10, padding: '10px 14px', marginBottom: 14 }}>
                  <div style={{ fontSize: '0.73rem', color: '#22d3ee', fontWeight: 700, textTransform: 'uppercase', marginBottom: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={13} /> Why TerraGuard Estimated This Risk
                  </div>
                  <div style={{ fontSize: '0.88rem', color: '#f1f5f9', lineHeight: 1.5 }}>{pred.explanation}</div>
                </div>

                <div className="grid-2">
                  {/* Feature Contribution Breakdown */}
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase' }}>
                      Top Contributing Factors (Local Feature Sensitivity)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                      {pred.contributing_factors.map((f) => {
                        const barColor =
                          f.direction === 'increases_risk'
                            ? '#f97316'
                            : f.direction === 'mitigates_risk'
                              ? '#22c55e'
                              : '#64748b';
                        return (
                          <div key={f.feature}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.79rem', marginBottom: 3 }}>
                              <span>
                                {f.label} <span className="mono" style={{ color: '#94a3b8' }}>({f.value_display})</span>
                              </span>
                              <span style={{ color: barColor, fontWeight: 600 }}>
                                {f.contribution_pct.toFixed(1)}% · {f.direction === 'increases_risk' ? 'Increases Risk' : f.direction === 'mitigates_risk' ? 'Mitigates' : 'Neutral'}
                              </span>
                            </div>
                            <div className="factor-bar-bg">
                              <div className="factor-bar-fill" style={{ width: `${Math.min(100, f.contribution_pct * 1.8)}%`, background: barColor }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recommended Precautions */}
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8, textTransform: 'uppercase' }}>
                      Recommended Precautionary Actions
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                      {pred.recommended_precautions.map((act, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.82rem', color: '#e2e8f0', background: '#071022', padding: '8px 10px', borderRadius: 8 }}>
                          <CheckCircle2 size={15} color="#22d3ee" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{act}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Uncertainty & Future Modular Architecture */}
          <div className="panel">
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
              <ShieldCheck size={15} color="#fbbf24" style={{ verticalAlign: 'middle' }} /> <strong>Model Uncertainty Note:</strong>{' '}
              {predictionData.uncertainty_note}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <strong>Modular Future Hazard Expansion Pipeline:</strong> {predictionData.future_modules_supported.join(' · ')}
            </div>
          </div>
        </>
      ) : (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Select a location and click <strong>Run AI Assessment</strong> to compute explainable hazard probabilities.
          </p>
        </div>
      )}
    </div>
  );
}
