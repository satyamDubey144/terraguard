import React, { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  BrainCircuit,
  FileText,
  History,
  Home,
  LayoutDashboard,
  Menu,
  Satellite,
  X,
} from 'lucide-react';
import { api } from './api/client';
import { DataModeBadge, RiskBadge, TerraGuardLogo } from './components/RiskBadge';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { SatellitePage } from './pages/SatellitePage';
import { PredictionPage } from './pages/PredictionPage';
import { HistoryPage } from './pages/HistoryPage';
import { AlertsPage } from './pages/AlertsPage';
import { ReportsPage } from './pages/ReportsPage';

const NAV_ITEMS = [
  { id: 'landing', label: 'Overview & Mission', icon: Home },
  { id: 'dashboard', label: 'Control Dashboard', icon: LayoutDashboard },
  { id: 'satellite', label: 'Satellite Intelligence', icon: Satellite },
  { id: 'predict', label: 'AI Prediction Engine', icon: BrainCircuit },
  { id: 'history', label: 'Disaster History', icon: History },
  { id: 'alerts', label: 'Alerts & Warnings', icon: BellRing },
  { id: 'reports', label: 'Location Reports', icon: FileText },
];

export default function App() {
  const [page, setPage] = useState('landing');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [health, setHealth] = useState(null);
  const [riskMap, setRiskMap] = useState(null);
  const [historyData, setHistoryData] = useState(null);
  const [alertsData, setAlertsData] = useState(null);

  const [selectedCoord, setSelectedCoord] = useState({
    lat: 11.5515,
    lon: 76.1328,
    name: 'Wayanad (Meppadi-Mundakkai)',
  });
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [predictionData, setPredictionData] = useState(null);

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [globalError, setGlobalError] = useState('');

  const refreshAlerts = useCallback(async () => {
    try {
      const al = await api.getAlerts();
      setAlertsData(al);
    } catch {
      // handled silently
    }
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const [h, rm, hist, al] = await Promise.all([
        api.getHealth(),
        api.getRiskMap(),
        api.getHistory(),
        api.getAlerts(),
      ]);
      setHealth(h);
      setRiskMap(rm);
      setHistoryData(hist);
      setAlertsData(al);
    } catch (err) {
      setGlobalError(`Backend connection failed: ${err.message}. Ensure FastAPI server is running on port 8000.`);
    }
  }, []);

  const handleSelectLocation = useCallback(async (lat, lon, name) => {
    setSelectedCoord({ lat, lon, name });
    setLoadingLocation(true);
    setGlobalError('');
    try {
      const [loc, pred] = await Promise.all([
        api.getLocation(lat, lon, name),
        api.predictRisk({ latitude: lat, longitude: lon, location_name: name }),
      ]);
      setSelectedLocation(loc);
      setPredictionData(pred);
      setSelectedCoord({ lat, lon, name: loc.location_name });
      refreshAlerts();
    } catch (err) {
      setGlobalError(`Location intelligence error: ${err.message}`);
    } finally {
      setLoadingLocation(false);
    }
  }, [refreshAlerts]);

  const handleRunPrediction = useCallback(
    async (latArg, lonArg) => {
      const lat = latArg ?? selectedCoord.lat;
      const lon = lonArg ?? selectedCoord.lon;
      setPredicting(true);
      setGlobalError('');
      try {
        const pred = await api.predictRisk({
          latitude: lat,
          longitude: lon,
          location_name: selectedCoord.name,
        });
        setPredictionData(pred);
        await refreshAlerts();
      } catch (err) {
        setGlobalError(`Prediction failed: ${err.message}`);
      } finally {
        setPredicting(false);
      }
    },
    [selectedCoord, refreshAlerts]
  );

  const handleAcknowledgeAlert = async (alertId) => {
    try {
      await api.acknowledgeAlert(alertId);
      await refreshAlerts();
    } catch (err) {
      setGlobalError(err.message);
    }
  };

  useEffect(() => {
    loadBootstrap();
    handleSelectLocation(11.5515, 76.1328, 'Wayanad (Meppadi-Mundakkai)');
  }, []);

  const navigate = (nextPage) => {
    setPage(nextPage);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (page === 'landing') {
    return (
      <div style={{ minHeight: '100vh' }}>
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <TerraGuardLogo size={30} />
            <strong style={{ fontSize: '1rem' }}>TerraGuard</strong>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-secondary" onClick={() => navigate('satellite')}>Satellite Map</button>
            <button className="btn btn-secondary" onClick={() => navigate('predict')}>AI Engine</button>
            <button className="btn btn-primary" onClick={() => navigate('dashboard')}>Open Dashboard</button>
          </div>
        </header>
        {globalError && (
          <div style={{ maxWidth: 1260, margin: '14px auto 0', padding: '0 20px' }}>
            <div className="panel" style={{ borderColor: '#ef4444', color: '#fecaca' }}>{globalError}</div>
          </div>
        )}
        <LandingPage
          onNavigate={navigate}
          health={health}
          riskMap={riskMap}
          historyCount={historyData?.total_records}
          activeAlertCount={alertsData?.total_active}
        />
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand-box" onClick={() => navigate('landing')}>
          <TerraGuardLogo size={34} />
          <div>
            <div className="brand-title">TerraGuard</div>
            <div className="brand-sub">Disaster Intelligence</div>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = page === item.id;
            return (
              <button
                key={item.id}
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={17} color={isActive ? '#22d3ee' : '#94a3b8'} />
                  {item.label}
                </span>
                {item.id === 'alerts' && (alertsData?.total_active ?? 0) > 0 && (
                  <span className="nav-badge">{alertsData.total_active}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, fontSize: '0.73rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
          <div><strong>Preliminary AI Advisory Tool</strong></div>
          <div>Not an official government alert system. Verify with IMD / NDMA.</div>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="btn btn-secondary mobile-menu-btn"
              style={{ padding: '6px 10px' }}
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
            >
              {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <div>
              <div style={{ fontSize: '0.96rem', fontWeight: 700 }}>
                {NAV_ITEMS.find((n) => n.id === page)?.label}
              </div>
              <div className="mono" style={{ fontSize: '0.73rem', color: '#67e8f9' }}>
                ACTIVE TARGET: {selectedLocation?.location_name || selectedCoord.name} ({selectedCoord.lat.toFixed(3)}°, {selectedCoord.lon.toFixed(3)}°)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {selectedLocation?.weather && <DataModeBadge mode={selectedLocation.weather.data_mode} />}
            {predictionData && (
              <RiskBadge category={predictionData.overall_risk_category} score={predictionData.overall_risk_score} />
            )}
          </div>
        </header>

        <main className="page-content">
          {globalError && (
            <div className="panel" style={{ borderColor: '#ef4444', color: '#fecaca', marginBottom: 16 }}>
              {globalError}
            </div>
          )}

          {page === 'dashboard' && (
            <DashboardPage
              riskMap={riskMap}
              alertsData={alertsData}
              historyData={historyData}
              selectedLocation={selectedLocation}
              selectedCoord={selectedCoord}
              onSelectLocation={handleSelectLocation}
              onNavigate={navigate}
            />
          )}

          {page === 'satellite' && (
            <SatellitePage
              riskMap={riskMap}
              historyData={historyData}
              selectedCoord={selectedCoord}
              selectedLocation={selectedLocation}
              predictionData={predictionData}
              loadingLocation={loadingLocation}
              onSelectLocation={handleSelectLocation}
              onRunPrediction={() => handleRunPrediction()}
              onNavigate={navigate}
            />
          )}

          {page === 'predict' && (
            <PredictionPage
              zones={riskMap?.zones ?? []}
              selectedLocation={selectedLocation}
              selectedCoord={selectedCoord}
              predictionData={predictionData}
              predicting={predicting}
              onSelectLocation={handleSelectLocation}
              onRunPrediction={handleRunPrediction}
              onNavigate={navigate}
            />
          )}

          {page === 'history' && (
            <HistoryPage
              historyData={historyData}
              onSelectLocation={handleSelectLocation}
              onNavigate={navigate}
            />
          )}

          {page === 'alerts' && (
            <AlertsPage
              alertsData={alertsData}
              onAcknowledge={handleAcknowledgeAlert}
              onSelectLocation={handleSelectLocation}
              onNavigate={navigate}
            />
          )}

          {page === 'reports' && (
            <ReportsPage
              selectedCoord={selectedCoord}
              zones={riskMap?.zones ?? []}
              onSelectLocation={handleSelectLocation}
            />
          )}
        </main>
      </div>
    </div>
  );
}
