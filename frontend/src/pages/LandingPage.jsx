import React from 'react';
import {
  Activity,
  ArrowRight,
  BellRing,
  BrainCircuit,
  CloudRain,
  Database,
  FileText,
  Globe2,
  Satellite,
  ShieldCheck,
} from 'lucide-react';
import { TerraGuardLogo } from '../components/RiskBadge';

export function LandingPage({ onNavigate, health, riskMap, historyCount, activeAlertCount }) {
  const features = [
    {
      icon: Satellite,
      title: 'Satellite & DEM Intelligence',
      desc: 'Analyses Copernicus/SRTM elevation, slope gradients, river proximity, drainage convergence, and dated Sentinel-1/2 NDVI & NDWI composites.',
    },
    {
      icon: CloudRain,
      title: 'Real-Time Weather & 72h Forecast',
      desc: 'Live Open-Meteo meteorological telemetry (or OpenWeatherMap) tracking temperature, pressure, rainfall intensity, and 7-day precipitation outlooks.',
    },
    {
      icon: Database,
      title: 'Authentic Historical Archive',
      desc: 'Spatially matches curated disaster records from NDMA, IMD, GSI, CWC, EM-DAT, and NASA Earth Observatory without fabricating events.',
    },
    {
      icon: BrainCircuit,
      title: 'Explainable AI Risk Engine',
      desc: 'Scikit-learn Random Forest & Gradient Boosting models quantify feature contributions and explain why a region is vulnerable.',
    },
    {
      icon: BellRing,
      title: 'Early Warning Advisories',
      desc: 'Generates transparent preliminary risk advisories with precautions, clearly distinguished from official government emergency alerts.',
    },
    {
      icon: FileText,
      title: 'PDF Location Risk Reports',
      desc: 'Exports comprehensive 9-section vulnerability reports containing terrain metrics, weather, history, AI scores, and safety guidance.',
    },
  ];

  return (
    <div style={{ maxWidth: 1260, margin: '0 auto', padding: '24px 20px 60px' }}>
      {/* Hero */}
      <div
        className="panel"
        style={{
          padding: '44px 36px',
          background: 'radial-gradient(circle at top right, rgba(34,211,238,0.16), rgba(15,29,54,0.96) 55%)',
          borderColor: 'var(--border-strong)',
          marginBottom: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
          <TerraGuardLogo size={48} />
          <div>
            <div className="badge badge-cyan" style={{ marginBottom: 6 }}>
              AI-POWERED GEOSPATIAL & DISASTER INTELLIGENCE
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 3.6vw, 2.8rem)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              TerraGuard
            </h1>
          </div>
        </div>

        <p style={{ fontSize: '1.12rem', color: '#e2e8f0', maxWidth: 820, lineHeight: 1.6, margin: '0 0 18px' }}>
          <strong>TerraGuard — AI-Powered Disaster Prediction and Early Warning System</strong> integrates historical
          disaster records, satellite-derived terrain intelligence, real-time weather conditions, and explainable
          machine learning to assess flood, landslide, and extreme rainfall risks before disasters strike.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 24 }}>
          <button className="btn btn-primary" style={{ padding: '12px 22px', fontSize: '0.95rem' }} onClick={() => onNavigate('dashboard')}>
            Explore Dashboard <ArrowRight size={17} />
          </button>
          <button className="btn btn-secondary" style={{ padding: '12px 20px', fontSize: '0.95rem' }} onClick={() => onNavigate('satellite')}>
            <Globe2 size={17} /> Open Satellite Map
          </button>
          <button className="btn btn-secondary" style={{ padding: '12px 20px', fontSize: '0.95rem' }} onClick={() => onNavigate('predict')}>
            <BrainCircuit size={17} /> Run AI Risk Assessment
          </button>
        </div>

        {/* Live Telemetry Strip */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 13, 28, 0.7)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>MONITORED BASINS & RIDGES</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#22d3ee' }}>{riskMap?.total_zones ?? 14}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 13, 28, 0.7)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>DOCUMENTED DISASTER RECORDS</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#38bdf8' }}>{historyCount ?? 18}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 13, 28, 0.7)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>ACTIVE AI ADVISORIES</div>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#fb923c' }}>{activeAlertCount ?? 2}</div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 13, 28, 0.7)', border: '1px solid var(--border-subtle)' }}>
            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>ML ENGINE STATUS</div>
            <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#4ade80', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Activity size={16} /> {health?.status === 'healthy' ? '3 Models Active' : 'Initializing'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Objectives & Key Features */}
      <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 14 }}>Core Platform Capabilities</h2>
      <div className="grid-3" style={{ marginBottom: 24 }}>
        {features.map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(34,211,238,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(34,211,238,0.3)' }}>
                <Icon size={20} color="#22d3ee" />
              </div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{f.title}</h3>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          );
        })}
      </div>

      {/* About & Scientific Integrity */}
      <div className="panel" style={{ borderColor: 'rgba(245, 158, 11, 0.3)' }}>
        <div className="panel-header">
          <h3 className="panel-title">
            <ShieldCheck size={18} color="#fbbf24" /> About TerraGuard & Scientific Transparency
          </h3>
          <span className="badge badge-amber">Modular Hazard Architecture</span>
        </div>
        <p style={{ margin: '0 0 10px', fontSize: '0.87rem', color: '#cbd5e1', lineHeight: 1.6 }}>
          TerraGuard focuses initially on <strong>Floods</strong>, <strong>Landslides</strong>, and{' '}
          <strong>Heavy Rainfall Hazards</strong>, built on a modular ML registry ready to integrate Cyclones, Droughts,
          Wildfires, Extreme Heat, and Convective Storms.
        </p>
        <p style={{ margin: 0, fontSize: '0.83rem', color: '#fde68a', lineHeight: 1.5 }}>
          <strong>Important Notice:</strong> AI predictions are preliminary decision-support estimates calibrated on
          curated hydro-meteorological and terrain benchmark features. Satellite basemaps represent periodic reference
          mosaics rather than live video streams. TerraGuard is not an official government emergency alert system —
          always prioritize bulletins from IMD, NDMA, GSI, CWC, and local civil authorities.
        </p>
      </div>
    </div>
  );
}
