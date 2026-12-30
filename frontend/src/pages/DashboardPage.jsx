import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CloudRain,
  Database,
  MapPin,
  ShieldAlert,
  Thermometer,
  Wind,
} from 'lucide-react';
import { InteractiveMap } from '../components/InteractiveMap';
import { LocationRiskComparisonChart, RainfallForecastChart, RiskDistributionChart } from '../components/Charts';
import { DataModeBadge, RiskBadge } from '../components/RiskBadge';

export function DashboardPage({
  riskMap,
  alertsData,
  historyData,
  selectedLocation,
  selectedCoord,
  onSelectLocation,
  onNavigate,
}) {
  const zones = riskMap?.zones ?? [];
  const activeAlerts = (alertsData?.alerts ?? []).filter((a) => a.is_active);
  const wx = selectedLocation?.weather;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Warning Banner if active high/critical alerts exist */}
      {activeAlerts.length > 0 && (
        <div className="alert-banner-critical">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={20} color="#f87171" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#fecaca' }}>
                {activeAlerts[0].title}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#fed7aa' }}>
                Preliminary AI Advisory (Not an official government alert) · {activeAlerts[0].summary}
              </div>
            </div>
          </div>
          <button className="btn btn-danger" onClick={() => onNavigate('alerts')}>
            View {activeAlerts.length} Active Alert(s)
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Locations Monitored</span>
          <span className="kpi-value" style={{ color: '#22d3ee' }}>{riskMap?.total_zones ?? 0}</span>
          <span className="kpi-sub">Basins, coastlines & mountain ridges</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">High / Critical Zones</span>
          <span className="kpi-value" style={{ color: '#f97316' }}>{riskMap?.high_or_critical_count ?? 0}</span>
          <span className="kpi-sub">Elevated terrain + weather vulnerability</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Moderate Risk Zones</span>
          <span className="kpi-value" style={{ color: '#eab308' }}>{riskMap?.moderate_count ?? 0}</span>
          <span className="kpi-sub">Watchlist under seasonal rainfall</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Historical Events DB</span>
          <span className="kpi-value" style={{ color: '#38bdf8' }}>{historyData?.total_records ?? 0}</span>
          <span className="kpi-sub">NDMA · IMD · GSI · EM-DAT · NASA</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active Advisories</span>
          <span className="kpi-value" style={{ color: '#ef4444' }}>{alertsData?.total_active ?? 0}</span>
          <span className="kpi-sub">Preliminary AI early warnings</span>
        </div>
      </div>

      {/* Weather Overview + Map Preview */}
      <div className="grid-map-layout">
        <div>
          <div className="panel" style={{ marginBottom: 18 }}>
            <div className="panel-header">
              <h3 className="panel-title">
                <MapPin size={17} color="#22d3ee" /> Satellite & Risk Map Preview
              </h3>
              <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.78rem' }} onClick={() => onNavigate('satellite')}>
                Full Satellite Intelligence <ArrowUpRight size={14} />
              </button>
            </div>
            <InteractiveMap
              zones={zones}
              historicalEvents={historyData?.records ?? []}
              selectedCoord={selectedCoord}
              onSelectLocation={onSelectLocation}
              height={340}
              compact
            />
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Location-Wise Multi-Hazard Risk Comparison</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>AI Risk Score (0-100)</span>
            </div>
            <LocationRiskComparisonChart zones={zones} />
          </div>
        </div>

        {/* Right column: Selected Weather + Risk Distribution + Recent Alerts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">
                <CloudRain size={17} color="#38bdf8" /> Weather Overview
              </h3>
              {wx && <DataModeBadge mode={wx.data_mode} />}
            </div>
            {wx ? (
              <>
                <div style={{ fontSize: '0.86rem', fontWeight: 700, marginBottom: 8 }}>
                  {selectedLocation.location_name} ({selectedLocation.region})
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 12 }}>
                  <div style={{ background: '#071022', padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}><Thermometer size={11} /> TEMP</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{wx.temperature_c}°C</div>
                  </div>
                  <div style={{ background: '#071022', padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}><CloudRain size={11} /> 72H FCST</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#22d3ee' }}>{wx.rainfall_72h_forecast_mm} mm</div>
                  </div>
                  <div style={{ background: '#071022', padding: 10, borderRadius: 10 }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}><Wind size={11} /> WIND</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>{wx.wind_speed_kmh} km/h</div>
                  </div>
                </div>
                <RainfallForecastChart forecast={wx.forecast_7d} />
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  {wx.source} · Updated {wx.last_updated_utc.slice(0, 19).replace('T', ' ')} UTC
                </div>
              </>
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>Loading weather telemetry...</p>
            )}
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title">Risk Tier Distribution</h3>
            </div>
            <RiskDistributionChart riskMap={riskMap} />
          </div>

          <div className="panel">
            <div className="panel-header">
              <h3 className="panel-title"><Bell size={16} color="#f97316" /> Recent Advisories</h3>
              <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => onNavigate('alerts')}>
                All Alerts
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(alertsData?.alerts ?? []).slice(0, 3).map((al) => (
                <div key={al.id} style={{ padding: 10, borderRadius: 10, background: '#071022', border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: '0.82rem' }}>{al.location_name}</strong>
                    <RiskBadge category={al.risk_category} score={al.risk_score} />
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 4 }}>{al.summary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Monitored Locations Table */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title"><Database size={17} color="#22d3ee" /> Monitored Locations Risk Matrix</h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Click any row to inspect & run explainable AI</span>
        </div>
        <div className="table-wrap">
          <table className="tg-table">
            <thead>
              <tr>
                <th>Location</th>
                <th>Region</th>
                <th>Elev / Slope</th>
                <th>Flood</th>
                <th>Landslide</th>
                <th>Heavy Rain</th>
                <th>Overall Risk</th>
                <th>History</th>
              </tr>
            </thead>
            <tbody>
              {zones.map((z) => (
                <tr
                  key={z.id}
                  className="clickable"
                  onClick={() => {
                    onSelectLocation(z.latitude, z.longitude, z.name);
                  }}
                >
                  <td style={{ fontWeight: 600 }}>{z.name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{z.region}</td>
                  <td className="mono" style={{ fontSize: '0.78rem' }}>{z.elevation_m}m / {z.slope_deg}°</td>
                  <td>{z.flood_risk_score.toFixed(1)}</td>
                  <td>{z.landslide_risk_score.toFixed(1)}</td>
                  <td>{z.heavy_rainfall_risk_score.toFixed(1)}</td>
                  <td><RiskBadge category={z.overall_risk_category} /></td>
                  <td>{z.historical_event_count} events</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
