import React from 'react';
import { AlertTriangle, CheckCircle2, Info, Radio, ShieldAlert } from 'lucide-react';

export function TerraGuardLogo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="tgGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <path
        d="M20 3L34 8.5V19.5C34 28.2 28 34.8 20 37.5C12 34.8 6 28.2 6 19.5V8.5L20 3Z"
        fill="rgba(14,165,233,0.16)"
        stroke="url(#tgGrad)"
        strokeWidth="2.4"
      />
      <circle cx="20" cy="19" r="7.5" stroke="#22d3ee" strokeWidth="1.6" strokeDasharray="3 2" />
      <path d="M12 21.5C14.5 18 17 18 20 21.5C23 25 25.5 24.5 28 19" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="14" r="2" fill="#22d3ee" />
    </svg>
  );
}

export function RiskBadge({ category, score }) {
  const cls =
    category === 'Critical'
      ? 'risk-critical'
      : category === 'High'
        ? 'risk-high'
        : category === 'Moderate'
          ? 'risk-moderate'
          : 'risk-low';

  const Icon =
    category === 'Critical' || category === 'High'
      ? ShieldAlert
      : category === 'Moderate'
        ? AlertTriangle
        : CheckCircle2;

  return (
    <span className={`badge ${cls}`}>
      <Icon size={13} />
      {category}
      {score !== undefined && score !== null ? ` · ${Number(score).toFixed(0)}/100` : ''}
    </span>
  );
}

export function DataModeBadge({ mode }) {
  if (mode === 'live_api') {
    return (
      <span className="badge badge-cyan" title="Live meteorological / DEM API response">
        <Radio size={12} /> Live API Data
      </span>
    );
  }
  if (mode === 'simulated_demo') {
    return (
      <span className="badge badge-amber" title="External API unreachable; showing clearly labeled demonstration fallback">
        <Info size={12} /> Simulated Demo Mode
      </span>
    );
  }
  return (
    <span className="badge badge-cyan" title="Curated reference dataset from public disaster archives">
      <Info size={12} /> Curated Reference
    </span>
  );
}

export function riskColorHex(categoryOrScore) {
  if (typeof categoryOrScore === 'number') {
    if (categoryOrScore >= 75) return '#ef4444';
    if (categoryOrScore >= 52) return '#f97316';
    if (categoryOrScore >= 28) return '#eab308';
    return '#22c55e';
  }
  switch (categoryOrScore) {
    case 'Critical':
      return '#ef4444';
    case 'High':
      return '#f97316';
    case 'Moderate':
      return '#eab308';
    default:
      return '#22c55e';
  }
}
