import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, MapPin, Search } from 'lucide-react';
import { api } from '../api/client';
import { riskColorHex } from './RiskBadge';

const BASE_LAYERS = {
  standard: {
    label: '1. Standard Map (OSM)',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  satellite: {
    label: '2. Satellite View (Periodic Imagery)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Esri, Maxar, Earthstar Geographics (Periodic Reference Mosaic, Not Live)',
  },
  terrain: {
    label: '3. Terrain View (Topo & Relief)',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: &copy; OpenStreetMap, SRTM | Style: &copy; OpenTopoMap',
  },
};

export function InteractiveMap({
  zones = [],
  historicalEvents = [],
  selectedCoord,
  onSelectLocation,
  height = 500,
  compact = false,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const baseTileRef = useRef(null);
  const overlayGroupRef = useRef(null);
  const markerRef = useRef(null);

  const [baseLayer, setBaseLayer] = useState('satellite');
  const [overlays, setOverlays] = useState({
    historical: true,
    flood: true,
    landslide: true,
    aiPrediction: true,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [selectedCoord?.lat ?? 20.5937, selectedCoord?.lon ?? 78.9629],
      zoom: compact ? 4 : 5,
      zoomControl: true,
    });

    const initialTile = L.tileLayer(BASE_LAYERS.satellite.url, {
      attribution: BASE_LAYERS.satellite.attribution,
      maxZoom: 18,
    }).addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      const { lat, lng } = e.latlng;
      onSelectLocation?.(Number(lat.toFixed(4)), Number(lng.toFixed(4)));
    });

    mapInstanceRef.current = map;
    baseTileRef.current = initialTile;
    overlayGroupRef.current = overlayGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch Base Layer (Standard / Satellite / Terrain)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (baseTileRef.current) {
      map.removeLayer(baseTileRef.current);
    }
    const cfg = BASE_LAYERS[baseLayer];
    baseTileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
    baseTileRef.current.bringToBack();
  }, [baseLayer]);

  // Pan & mark selected coordinate
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedCoord) return;

    if (markerRef.current) {
      map.removeLayer(markerRef.current);
    }
    markerRef.current = L.circleMarker([selectedCoord.lat, selectedCoord.lon], {
      radius: 9,
      color: '#22d3ee',
      weight: 3,
      fillColor: '#0ea5e9',
      fillOpacity: 0.65,
    })
      .bindPopup(
        `<strong>${selectedCoord.name || 'Selected Location'}</strong><br/>Lat: ${selectedCoord.lat.toFixed(4)}, Lon: ${selectedCoord.lon.toFixed(4)}`
      )
      .addTo(map);

    map.setView([selectedCoord.lat, selectedCoord.lon], Math.max(map.getZoom(), compact ? 5 : 6), { animate: true });
  }, [selectedCoord?.lat, selectedCoord?.lon, selectedCoord?.name]);

  // Render overlay layers (4. Historical, 5. Flood, 6. Landslide, 7. AI Prediction)
  useEffect(() => {
    const group = overlayGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (overlays.flood) {
      zones.forEach((z) => {
        const color = riskColorHex(z.flood_risk_score);
        L.circle([z.latitude, z.longitude], {
          radius: 42000,
          color,
          weight: 1.4,
          fillColor: color,
          fillOpacity: 0.18,
        })
          .bindPopup(
            `<strong>Flood Risk Zone: ${z.name}</strong><br/>Flood Score: ${z.flood_risk_score.toFixed(1)}/100<br/>Elevation: ${z.elevation_m} m`
          )
          .on('click', () => onSelectLocation?.(z.latitude, z.longitude, z.name))
          .addTo(group);
      });
    }

    if (overlays.landslide) {
      zones
        .filter((z) => z.slope_deg >= 12 || z.primary_hazard === 'landslide')
        .forEach((z) => {
          const color = riskColorHex(z.landslide_risk_score);
          L.circle([z.latitude, z.longitude], {
            radius: 26000,
            color,
            weight: 2,
            dashArray: '5 4',
            fillColor: color,
            fillOpacity: 0.24,
          })
            .bindPopup(
              `<strong>Landslide Risk Zone: ${z.name}</strong><br/>Landslide Score: ${z.landslide_risk_score.toFixed(1)}/100<br/>Slope: ${z.slope_deg}°`
            )
            .on('click', () => onSelectLocation?.(z.latitude, z.longitude, z.name))
            .addTo(group);
        });
    }

    if (overlays.aiPrediction) {
      zones.forEach((z) => {
        const color = riskColorHex(z.overall_risk_category);
        L.circleMarker([z.latitude, z.longitude], {
          radius: 7,
          color: '#ffffff',
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.92,
        })
          .bindPopup(
            `<strong>${z.name}</strong> (${z.region})<br/>AI Overall Risk: <b>${z.overall_risk_category}</b><br/>Flood: ${z.flood_risk_score.toFixed(0)} · Landslide: ${z.landslide_risk_score.toFixed(0)} · Heavy Rain: ${z.heavy_rainfall_risk_score.toFixed(0)}`
          )
          .on('click', () => onSelectLocation?.(z.latitude, z.longitude, z.name))
          .addTo(group);
      });
    }

    if (overlays.historical) {
      historicalEvents.forEach((ev) => {
        L.circleMarker([ev.latitude, ev.longitude], {
          radius: 5,
          color: '#38bdf8',
          weight: 2,
          fillColor: '#0284c7',
          fillOpacity: 0.85,
        })
          .bindPopup(
            `<strong>${ev.event_title}</strong><br/>Date: ${ev.event_date} · Severity: ${ev.severity}<br/>Type: ${ev.disaster_type.replace('_', ' ')}<br/>Source: ${ev.data_source}`
          )
          .on('click', () => onSelectLocation?.(ev.latitude, ev.longitude, ev.location_name))
          .addTo(group);
      });
    }
  }, [zones, historicalEvents, overlays]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return;
    setSearching(true);
    try {
      const res = await api.searchLocations(searchQuery.trim());
      setSearchResults(res.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const toggleOverlay = (key) => setOverlays((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="panel" style={{ padding: 14 }}>
      {!compact && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flex: '1 1 280px', maxWidth: 460 }}>
              <input
                className="input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, valley, river basin, or station (e.g. Wayanad, Assam, Shimla)..."
              />
              <button className="btn btn-primary" type="submit" disabled={searching}>
                <Search size={15} /> {searching ? '...' : 'Search'}
              </button>
            </form>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {Object.entries(BASE_LAYERS).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  className={`btn ${baseLayer === key ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '7px 11px', fontSize: '0.78rem' }}
                  onClick={() => setBaseLayer(key)}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>

          {searchResults.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: '8px 10px', background: '#071022', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', alignSelf: 'center' }}>Matches:</span>
              {searchResults.map((item, idx) => (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  className="btn btn-secondary"
                  style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() => {
                    onSelectLocation?.(item.latitude, item.longitude, item.name);
                    setSearchResults([]);
                  }}
                >
                  <MapPin size={12} color="#22d3ee" /> {item.name} ({item.region})
                </button>
              ))}
            </div>
          )}

          {/* Overlay toggles (Layers 4-7) */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Layers size={14} color="#22d3ee" /> Overlay Layers:
            </span>
            {[
              ['historical', '4. Historical Disaster Layer'],
              ['flood', '5. Flood Risk Layer'],
              ['landslide', '6. Landslide Risk Layer'],
              ['aiPrediction', '7. AI Prediction Layer'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleOverlay(key)}
                className="badge"
                style={{
                  cursor: 'pointer',
                  background: overlays[key] ? 'rgba(34, 211, 238, 0.16)' : 'rgba(15, 23, 42, 0.7)',
                  color: overlays[key] ? '#67e8f9' : '#64748b',
                  borderColor: overlays[key] ? 'rgba(34, 211, 238, 0.45)' : 'rgba(100, 116, 139, 0.3)',
                }}
              >
                {overlays[key] ? '✓ ' : ''}
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div ref={mapContainerRef} style={{ width: '100%', height: `${height}px`, borderRadius: 12 }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <span><span style={{ color: '#ef4444' }}>●</span> Critical (75+)</span>
          <span><span style={{ color: '#f97316' }}>●</span> High (52-74)</span>
          <span><span style={{ color: '#eab308' }}>●</span> Moderate (28-51)</span>
          <span><span style={{ color: '#22c55e' }}>●</span> Low (&lt;28)</span>
          <span><span style={{ color: '#38bdf8' }}>●</span> Historical Disaster Record</span>
        </div>
        <div>
          Basemap: Periodic reference mosaic (not live imagery) · Click anywhere to analyze coordinates
        </div>
      </div>
    </div>
  );
}
