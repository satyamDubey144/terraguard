import React from 'react';
import {
  CloudRain,
  Compass,
  FileText,
  History,
  Mountain,
  ShieldAlert,
  Thermometer,
  Waves,
  Wind,
} from 'lucide-react';
import { DataModeBadge, RiskBadge } from './RiskBadge';

export function LocationPanel({
  locationData,
  predictionData,
  loading,
  onRunPrediction,
  onOpenReport,
  onOpenPredictionPage,
}) {
  if (loading) {
    return (
      <div className="panel">
        <div className="panel-title">Analyzing Location Intelligence...</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: 8 }}>
          Fetching DEM elevation, weather forecasts, historical disaster records, and AI risk inference...
        </p>
      </div>
    );
  }

  if (!locationData) {
    return (
      <div className="panel">
        <div className="panel-title">
          <Compass size={18} color="#22d3ee" /> Location Intelligence Panel
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: 10 }}>
          Click anywhere on the satellite map or select a monitored region to inspect elevation, terrain vulnerability,
          historical disasters, real-time weather, and AI predictions.
        </p>
      </div>
    );
  }

  const wx = locationData.weather;
  const sat = locationData.satellite_summary;

  return (
    <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700 }}>{locationData.location_name}</h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {locationData.region}, {locationData.country}
            </div>
          </div>
          <DataModeBadge mode={wx.data_mode} />
        </div>
        <div className="mono" style={{ fontSize: '0.76rem', color: '#67e8f9', marginTop: 6 }}>
          LAT {locationData.latitude.toFixed(4)}° · LON {locationData.longitude.toFixed(4)}°
        </div>
      </div>

      {/* Terrain & DEM */}
      <div style={{ background: 'rgba(7, 16, 34, 0.7)', borderRadius: 10, padding: 12, border: '1px solid var(--border-subtle)' }}>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Mountain size={14} color="#22d3ee" /> Geographical & Terrain Profile
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.82rem' }}>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Elevation (DEM):</span>{' '}
            <strong>{sat.elevation_m} m</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Slope:</span>{' '}
            <strong>{sat.slope_deg}°</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>River Dist:</span>{' '}
            <strong>{sat.river_proximity_km} km</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>NDVI:</span>{' '}
            <strong>{sat.vegetation_ndvi}</strong>
          </div>
        </div>
        <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: 8 }}>
          <strong>Terrain:</strong> {sat.terrain_type}
        </div>
        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 4 }}>
          Source: {sat.elevation_source}
        </div>
      </div>

      {/* Current Weather */}
      <div style={{ background: 'rgba(7, 16, 34, 0.7)', borderRadius: 10, padding: 12, border: '1px solid var(--border-subtle)' }}>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <CloudRain size={14} color="#38bdf8" /> Current Weather & 72h Forecast
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: '0.82rem' }}>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}><Thermometer size={11} /> Temp</div>
            <strong>{wx.temperature_c}°C</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}><Waves size={11} /> 24h Rain</div>
            <strong>{wx.rainfall_24h_mm} mm</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}><CloudRain size={11} /> 72h Fcst</div>
            <strong style={{ color: wx.rainfall_72h_forecast_mm > 75 ? '#fdba74' : '#f8fafc' }}>
              {wx.rainfall_72h_forecast_mm} mm
            </strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Humidity</div>
            <strong>{wx.humidity_pct}%</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}><Wind size={11} /> Wind</div>
            <strong>{wx.wind_speed_kmh} km/h</strong>
          </div>
          <div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Pressure</div>
            <strong>{wx.pressure_hpa} hPa</strong>
          </div>
        </div>
        <div style={{ fontSize: '0.76rem', color: '#93c5fd', marginTop: 8 }}>{wx.weather_pattern_alert}</div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
          Updated: {wx.last_updated_utc.slice(0, 19).replace('T', ' ')} UTC
        </div>
      </div>

      {/* AI Risk Summary */}
      <div style={{ background: 'rgba(7, 16, 34, 0.7)', borderRadius: 10, padding: 12, border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={14} color="#f97316" /> AI Predicted Risks
          </span>
          {predictionData && <RiskBadge category={predictionData.overall_risk_category} score={predictionData.overall_risk_score} />}
        </div>

        {predictionData ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {predictionData.predictions.map((p) => (
              <div key={p.disaster_type} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem' }}>
                <span>{p.display_name}</span>
                <RiskBadge category={p.risk_category} score={p.risk_score} />
              </div>
            ))}
            <p style={{ fontSize: '0.76rem', color: '#cbd5e1', margin: '4px 0 0', lineHeight: 1.4 }}>
              {predictionData.predictions[0]?.explanation}
            </p>
          </div>
        ) : (
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
            Click "Run AI Prediction" to compute explainable flood, landslide, and heavy rainfall risk scores.
          </p>
        )}
      </div>

      {/* Historical Disasters */}
      <div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <History size={14} color="#22d3ee" /> Nearby Historical Disasters ({locationData.nearby_historical_count})
        </div>
        {locationData.historical_records.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 150, overflowY: 'auto' }}>
            {locationData.historical_records.slice(0, 4).map((ev) => (
              <div key={ev.id} style={{ fontSize: '0.77rem', padding: '7px 9px', borderRadius: 8, background: 'rgba(15, 29, 54, 0.7)', border: '1px solid rgba(56,189,248,0.12)' }}>
                <div style={{ fontWeight: 600 }}>{ev.event_date} · {ev.event_title}</div>
                <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                  {ev.severity} · {ev.distance_km} km away · {ev.data_source}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            No curated historical events recorded within 150 km.
          </div>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" style={{ flex: 1 }} onClick={onRunPrediction}>
          Run AI Prediction
        </button>
        {onOpenPredictionPage && (
          <button className="btn btn-secondary" onClick={onOpenPredictionPage}>
            Explainability
          </button>
        )}
        {onOpenReport && (
          <button className="btn btn-secondary" onClick={onOpenReport}>
            <FileText size={15} /> Report
          </button>
        )}
      </div>
    </div>
  );
}
