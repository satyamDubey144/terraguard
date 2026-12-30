import React, { useState } from 'react';
import { BellRing, Check, Mail, MessageSquare, ShieldAlert } from 'lucide-react';
import { DataModeBadge, RiskBadge } from '../components/RiskBadge';

export function AlertsPage({ alertsData, onAcknowledge, onSelectLocation, onNavigate }) {
  const [filter, setFilter] = useState('all');
  const [emailDemo, setEmailDemo] = useState('');
  const [channelMsg, setChannelMsg] = useState('');

  const allAlerts = alertsData?.alerts ?? [];
  const filtered = allAlerts.filter((a) => {
    if (filter === 'active') return a.is_active;
    if (filter === 'archived') return !a.is_active;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="disclaimer-banner">
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Official Warning Distinction:</strong> {alertsData?.disclaimer}
        </div>
      </div>

      {/* Controls & Notification Channels */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <BellRing size={18} color="#f97316" /> Early Warning Feed ({alertsData?.total_active ?? 0} Active)
            </h3>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                ['all', 'All'],
                ['active', 'Active'],
                ['archived', 'Previous'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={`btn ${filter === key ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-secondary)' }}>
            Alerts are automatically generated whenever the AI Prediction Engine detects High or Critical disaster risk for a
            queried location.
          </p>
        </div>

        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title">Notification Channels</h3>
            <span className="badge badge-cyan">In-App Active</span>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ flex: 1 }}
              placeholder="Optional alert digest email (local UI preview)..."
              value={emailDemo}
              onChange={(e) => setEmailDemo(e.target.value)}
            />
            <button
              className="btn btn-secondary"
              onClick={() => {
                if (emailDemo.trim()) {
                  setChannelMsg(`Subscribed ${emailDemo.trim()} to preliminary in-session risk digests (Email/SMS gateway ready for production SMTP/Twilio).`);
                }
              }}
            >
              <Mail size={15} /> Save
            </button>
            <span className="badge badge-amber" title="Planned future integration">
              <MessageSquare size={12} /> SMS (Future)
            </span>
          </div>
          {channelMsg && <div style={{ fontSize: '0.77rem', color: '#67e8f9', marginTop: 8 }}>{channelMsg}</div>}
        </div>
      </div>

      {/* Alert Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {filtered.map((al) => (
          <div
            key={al.id}
            className="panel"
            style={{
              borderColor: al.is_active ? 'rgba(249, 115, 22, 0.45)' : 'var(--border-subtle)',
              opacity: al.is_active ? 1 : 0.8,
            }}
          >
            <div className="panel-header">
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                  <RiskBadge category={al.risk_category} score={al.risk_score} />
                  <span className="badge badge-cyan" style={{ textTransform: 'capitalize' }}>
                    {al.disaster_type.replace('_', ' ')}
                  </span>
                  <DataModeBadge mode={al.data_mode} />
                  <span className="badge" style={{ background: al.is_active ? 'rgba(239,68,68,0.16)' : 'rgba(100,116,139,0.2)', color: al.is_active ? '#fca5a5' : '#94a3b8' }}>
                    {al.is_active ? 'ACTIVE ADVISORY' : 'ARCHIVED'}
                  </span>
                </div>
                <h4 style={{ margin: 0, fontSize: '1.02rem' }}>{al.title}</h4>
                <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                  {al.location_name} ({al.latitude.toFixed(3)}, {al.longitude.toFixed(3)}) · Issued {al.created_at.slice(0, 19).replace('T', ' ')} UTC
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-secondary"
                  style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                  onClick={() => {
                    onSelectLocation(al.latitude, al.longitude, al.location_name);
                    onNavigate('satellite');
                  }}
                >
                  Inspect on Map
                </button>
                {al.is_active && (
                  <button
                    className="btn btn-primary"
                    style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                    onClick={() => onAcknowledge(al.id)}
                  >
                    <Check size={14} /> Acknowledge
                  </button>
                )}
              </div>
            </div>

            <p style={{ margin: '0 0 12px', fontSize: '0.86rem', color: '#e2e8f0', lineHeight: 1.5 }}>{al.summary}</p>

            <div className="grid-2">
              <div style={{ background: '#071022', padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 6 }}>
                  MAIN RISK FACTORS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  {al.contributing_factors.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              </div>
              <div style={{ background: '#071022', padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: '0.74rem', color: '#22d3ee', fontWeight: 700, marginBottom: 6 }}>
                  RECOMMENDED SAFETY PRECAUTIONS
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.5 }}>
                  {al.precautions.map((p, idx) => (
                    <li key={idx}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
