const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  getHealth: () => request('/health'),
  getRiskMap: () => request('/risk-map'),
  getLocation: (lat, lon, name) =>
    request(`/location?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}${name ? `&location_name=${encodeURIComponent(name)}` : ''}`),
  searchLocations: (q) => request(`/location/search?q=${encodeURIComponent(q)}`),
  getWeather: (lat, lon, name) =>
    request(`/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}${name ? `&location_name=${encodeURIComponent(name)}` : ''}`),
  getSatellite: (lat, lon) => request(`/satellite?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`),
  getHistory: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.lat !== undefined && params.lat !== null) qs.set('lat', params.lat);
    if (params.lon !== undefined && params.lon !== null) qs.set('lon', params.lon);
    if (params.radius_km) qs.set('radius_km', params.radius_km);
    if (params.disaster_type && params.disaster_type !== 'all') qs.set('disaster_type', params.disaster_type);
    const s = qs.toString();
    return request(`/history${s ? `?${s}` : ''}`);
  },
  predictRisk: (payload) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAlerts: (activeOnly) => {
    const qs = activeOnly === true ? '?active_only=true' : activeOnly === false ? '?active_only=false' : '';
    return request(`/alerts${qs}`);
  },
  acknowledgeAlert: (id) => request(`/alerts/${id}/acknowledge`, { method: 'POST' }),
  getReport: (lat, lon, name) =>
    request(`/reports?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}${name ? `&location_name=${encodeURIComponent(name)}` : ''}`),
  getReportPdfUrl: (lat, lon, name) =>
    `${API_BASE}/reports/pdf?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}${name ? `&location_name=${encodeURIComponent(name)}` : ''}`,
};
