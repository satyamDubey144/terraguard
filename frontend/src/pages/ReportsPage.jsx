import React, { useEffect, useState } from 'react';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { DataModeBadge, RiskBadge } from '../components/RiskBadge';

export function ReportsPage({ selectedCoord, zones = [], onSelectLocation }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lat = selectedCoord?.lat ?? 11.5515;
  const lon = selectedCoord?.lon ?? 76.1328;
  const name = selectedCoord?.name;

  const loadReport = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getReport(lat, lon, name);
      setReport(data);
    } catch (err) {
      setError(err.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [lat, lon, name]);

  const pdfUrl = api.getReportPdfUrl(lat, lon, name);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">
              <FileText size={18} color="#22d3ee" /> Detailed Location Disaster Risk Report
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
              9-section comprehensive intelligence dossier with one-click PDF export.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="select"
              style={{ width: 240 }}
              value={`${lat.toFixed(4)},${lon.toFixed(4)}`}
              onChange={(e) => {
                const [la, lo] = e.target.value.split(',').map(Number);
                const z = zones.find((item) => Math.abs(item.latitude - la) < 0.01 && Math.abs(item.longitude - lo) < 0.01);
                onSelectLocation(la, lo, z?.name);
              }}
            >
              {zones.map((z) => (
                <option key={z.id} value={`${z.latitude.toFixed(4)},${z.longitude.toFixed(4)}`}>
                  {z.name}
                </option>
              ))}
            </select>

            <button className="btn btn-secondary" onClick={loadReport} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <a className="btn btn-primary" href={pdfUrl} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
              <Download size={15} /> Export PDF Report
            </a>
          </div>
        </div>
      </div>

      {error && (
        <div className="panel" style={{ borderColor: '#ef4444', color: '#fecaca' }}>
          Error loading report: {error}
        </div>
      )}

      {loading && !report && (
        <div className="panel">Generating comprehensive location risk dossier...</div>
      )}

      {report && (
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14 }}>
            <div>
              <div className="mono" style={{ fontSize: '0.76rem', color: '#22d3ee' }}>
                REPORT ID: {report.report_id} · GENERATED {report.generated_at_utc.slice(0, 19).replace('T', ' ')} UTC
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem' }}>
                {report.location_info.location_name} ({report.location_info.region}, {report.location_info.country})
              </h2>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <DataModeBadge mode={report.ai_risk_assessment.data_mode} />
              <RiskBadge category={report.ai_risk_assessment.overall_risk_category} score={report.ai_risk_assessment.overall_risk_score} />
            </div>
          </div>

          <div className="disclaimer-banner">{report.data_provenance_and_disclaimer}</div>

          {/* Sections 1 & 2 */}
          <div className="grid-2">
            <div style={{ background: '#071022', padding: 14, borderRadius: 10 }}>
              <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>1. Location & 2. Geographical Characteristics</h4>
              <div style={{ fontSize: '0.83rem', lineHeight: 1.65, color: '#cbd5e1' }}>
                <div>Coordinates: <span className="mono">{report.location_info.latitude.toFixed(4)}°, {report.location_info.longitude.toFixed(4)}°</span></div>
                <div>Elevation (DEM): <strong>{report.geographical_characteristics.elevation_m} m</strong> ({report.geographical_characteristics.elevation_source})</div>
                <div>Slope: <strong>{report.geographical_characteristics.slope_deg}°</strong> · River Proximity: <strong>{report.geographical_characteristics.river_proximity_km} km</strong></div>
                <div>Terrain: {report.geographical_characteristics.terrain_type}</div>
                <div>Land Cover: {report.geographical_characteristics.land_cover}</div>
                <div>Soil: {report.geographical_characteristics.soil_permeability}</div>
              </div>
            </div>

            <div style={{ background: '#071022', padding: 14, borderRadius: 10 }}>
              <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>4. Current Weather & 6. Satellite Metrics</h4>
              <div style={{ fontSize: '0.83rem', lineHeight: 1.65, color: '#cbd5e1' }}>
                <div>Condition: <strong>{report.current_weather_conditions.weather_condition}</strong></div>
                <div>Temp: <strong>{report.current_weather_conditions.temperature_c}°C</strong> · Humidity: <strong>{report.current_weather_conditions.humidity_pct}%</strong></div>
                <div>Rain (24h / 72h Forecast): <strong>{report.current_weather_conditions.rainfall_24h_mm} mm / {report.current_weather_conditions.rainfall_72h_forecast_mm} mm</strong></div>
                <div>Drainage Index: <strong>{report.satellite_derived_information.drainage_density_index}</strong> · NDVI: <strong>{report.satellite_derived_information.vegetation_ndvi}</strong></div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Weather Source: {report.current_weather_conditions.source}
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: 7-Day Forecast */}
          <div>
            <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>5. Upcoming 7-Day Weather Forecast</h4>
            <div className="table-wrap">
              <table className="tg-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Condition</th>
                    <th>Temp Min / Max</th>
                    <th>Rainfall</th>
                    <th>Max Wind</th>
                  </tr>
                </thead>
                <tbody>
                  {report.upcoming_weather_forecasts.map((d) => (
                    <tr key={d.date}>
                      <td className="mono">{d.date}</td>
                      <td>{d.condition}</td>
                      <td>{d.temp_min_c}°C / {d.temp_max_c}°C</td>
                      <td className="mono">{d.precipitation_mm} mm</td>
                      <td>{d.wind_speed_max_kmh} km/h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3 & 7 & 8 */}
          <div className="grid-2">
            <div>
              <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>3. Historical Disaster Records ({report.historical_disaster_records.length})</h4>
              {report.historical_disaster_records.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {report.historical_disaster_records.slice(0, 5).map((r) => (
                    <div key={r.id} style={{ background: '#071022', padding: 10, borderRadius: 8, fontSize: '0.8rem' }}>
                      <strong>{r.event_date} · {r.event_title}</strong> ({r.severity})
                      <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{r.damage_record}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.74rem', marginTop: 2 }}>Source: {r.data_source}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>No curated historical events recorded within 150 km.</p>
              )}
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px', color: '#38bdf8' }}>7. AI Risk Assessment & 8. Contributing Factors</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {report.ai_risk_assessment.predictions.map((p) => (
                  <div key={p.disaster_type} style={{ background: '#071022', padding: 10, borderRadius: 8, fontSize: '0.81rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{p.display_name}</strong>
                      <RiskBadge category={p.risk_category} score={p.risk_score} />
                    </div>
                    <div style={{ color: '#cbd5e1', marginTop: 4 }}>{p.explanation}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 9: Safety Recommendations */}
          <div style={{ background: '#071022', padding: 14, borderRadius: 10 }}>
            <h4 style={{ margin: '0 0 8px', color: '#22d3ee' }}>9. Recommended Safety Actions</h4>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.84rem', color: '#e2e8f0', lineHeight: 1.6 }}>
              {report.safety_recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
