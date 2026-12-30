import React from 'react';
import { CalendarClock, Info, Layers, Satellite } from 'lucide-react';
import { InteractiveMap } from '../components/InteractiveMap';
import { LocationPanel } from '../components/LocationPanel';
import { DataModeBadge } from '../components/RiskBadge';

export function SatellitePage({
  riskMap,
  historyData,
  selectedCoord,
  selectedLocation,
  predictionData,
  loadingLocation,
  onSelectLocation,
  onRunPrediction,
  onNavigate,
}) {
  const sat = selectedLocation?.satellite_summary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="disclaimer-banner">
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Satellite Imagery Transparency:</strong> Map satellite basemaps (Esri World Imagery) and terrain views
          are periodic reference mosaics—<strong>not real-time live video</strong>. Sentinel-1 SAR (6–12 day revisit) and
          Sentinel-2 optical (5-day revisit) indices below carry explicit observation windows and source metadata.
        </div>
      </div>

      <div className="grid-map-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <InteractiveMap
            zones={riskMap?.zones ?? []}
            historicalEvents={historyData?.records ?? []}
            selectedCoord={selectedCoord}
            onSelectLocation={onSelectLocation}
            height={540}
          />

          {/* Temporal Satellite Change & Terrain Analysis */}
          {sat && (
            <div className="panel">
              <div className="panel-header">
                <h3 className="panel-title">
                  <Satellite size={18} color="#22d3ee" /> Satellite & DEM Terrain Vulnerability Analysis
                </h3>
                <DataModeBadge mode={sat.data_mode} />
              </div>

              <div className="grid-2" style={{ marginBottom: 14 }}>
                <div style={{ background: '#071022', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.76rem', color: '#38bdf8', fontWeight: 700, marginBottom: 6 }}>
                    FLOOD SUSCEPTIBILITY FACTORS (DEM & HYDROLOGY)
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                    {sat.flood_susceptibility_factors.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ background: '#071022', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontSize: '0.76rem', color: '#fb923c', fontWeight: 700, marginBottom: 6 }}>
                    LANDSLIDE SUSCEPTIBILITY FACTORS (SLOPE & COVER)
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                    {sat.landslide_susceptibility_factors.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <CalendarClock size={15} color="#22d3ee" /> Multi-Date Satellite Observation Comparison (Land Cover & Water Index)
              </div>
              <div className="grid-2">
                {sat.imagery_comparison.map((obs, idx) => (
                  <div key={idx} style={{ background: '#071022', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: '0.85rem' }}>{obs.period_label}</strong>
                      <span className="badge badge-cyan">{obs.is_live_imagery ? 'Live' : 'Periodic Composite'}</span>
                    </div>
                    <div className="mono" style={{ fontSize: '0.74rem', color: '#67e8f9', marginTop: 4 }}>
                      {obs.acquisition_window}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Sensor: {obs.sensor}
                    </div>
                    <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: '0.82rem' }}>
                      <span>NDVI (Vegetation): <strong>{obs.ndvi_vegetation_index}</strong></span>
                      <span>NDWI (Surface Water): <strong>{obs.ndwi_water_index}</strong></span>
                    </div>
                    <p style={{ margin: '6px 0 0', fontSize: '0.78rem', color: '#cbd5e1' }}>{obs.land_cover_note}</p>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 10 }}>
                <Layers size={12} style={{ verticalAlign: 'middle' }} /> {sat.observation_cadence_note}
              </div>
            </div>
          )}
        </div>

        <LocationPanel
          locationData={selectedLocation}
          predictionData={predictionData}
          loading={loadingLocation}
          onRunPrediction={onRunPrediction}
          onOpenPredictionPage={() => onNavigate('predict')}
          onOpenReport={() => onNavigate('reports')}
        />
      </div>
    </div>
  );
}
