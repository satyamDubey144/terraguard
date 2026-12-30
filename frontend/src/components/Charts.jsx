import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const tooltipStyle = {
  backgroundColor: '#0b1630',
  border: '1px solid rgba(56, 189, 248, 0.35)',
  borderRadius: '8px',
  color: '#f8fafc',
  fontSize: '12px',
};

export function RainfallForecastChart({ forecast = [] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <AreaChart data={forecast} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.6} />
            <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
        <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickFormatter={(d) => d.slice(5)} />
        <YAxis stroke="#94a3b8" fontSize={11} unit=" mm" />
        <Tooltip contentStyle={tooltipStyle} />
        <Area type="monotone" dataKey="precipitation_mm" name="Forecast Rainfall (mm)" stroke="#22d3ee" fill="url(#rainGrad)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function RiskDistributionChart({ riskMap }) {
  const data = [
    { name: 'High / Critical', value: riskMap?.high_or_critical_count ?? 0, color: '#f97316' },
    { name: 'Moderate', value: riskMap?.moderate_count ?? 0, color: '#eab308' },
    { name: 'Low', value: riskMap?.low_count ?? 0, color: '#22c55e' },
  ];

  return (
    <ResponsiveContainer width="100%" height={230}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={82} paddingAngle={4}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function LocationRiskComparisonChart({ zones = [] }) {
  const topZones = zones.slice(0, 8).map((z) => ({
    name: z.name.split(' ')[0],
    Flood: z.flood_risk_score,
    Landslide: z.landslide_risk_score,
    HeavyRain: z.heavy_rainfall_risk_score,
  }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={topZones} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
        <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
        <YAxis stroke="#94a3b8" fontSize={11} domain={[0, 100]} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend wrapperStyle={{ fontSize: '12px' }} />
        <Bar dataKey="Flood" fill="#3b82f6" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Landslide" fill="#f97316" radius={[4, 4, 0, 0]} />
        <Bar dataKey="HeavyRain" fill="#22d3ee" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DisasterFrequencyChart({ records = [] }) {
  const byType = records.reduce((acc, rec) => {
    const key = rec.disaster_type.replace('_', ' ');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const data = Object.entries(byType).map(([type, count]) => ({ type, count }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
        <XAxis dataKey="type" stroke="#94a3b8" fontSize={11} />
        <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Bar dataKey="count" name="Documented Events" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
