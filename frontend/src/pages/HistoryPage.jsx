import React, { useMemo, useState } from 'react';
import { Database, ExternalLink, Filter, History } from 'lucide-react';
import { DisasterFrequencyChart } from '../components/Charts';
import { RiskBadge } from '../components/RiskBadge';

export function HistoryPage({ historyData, onSelectLocation, onNavigate }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');

  const records = historyData?.records ?? [];
  const filtered = useMemo(() => {
    return records.filter((r) => {
      if (typeFilter !== 'all' && r.disaster_type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.event_title.toLowerCase().includes(q) ||
          r.location_name.toLowerCase().includes(q) ||
          r.region.toLowerCase().includes(q) ||
          r.country.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [records, typeFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">
            <History size={18} color="#22d3ee" /> Historical Disaster Intelligence Archive
          </h3>
          <span className="badge badge-cyan">{filtered.length} Verified Records</span>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          {historyData?.source_note} All records cite real documented disaster events and are never fabricated.
        </p>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ flex: '1 1 240px' }}>
            <input
              className="input"
              placeholder="Filter by event name, state, or country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Filter size={15} color="#94a3b8" />
            <select className="select" style={{ width: 190 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">All Hazard Types</option>
              <option value="flood">Floods</option>
              <option value="landslide">Landslides</option>
              <option value="heavy_rainfall">Heavy Rainfall</option>
            </select>
          </div>
        </div>
      </div>

      {/* Analytics + Pattern Summary */}
      <div className="grid-2">
        <div className="panel">
          <div className="panel-header">
            <h3 className="panel-title"><Database size={16} color="#38bdf8" /> Disaster Frequency by Type</h3>
          </div>
          <DisasterFrequencyChart records={filtered} />
        </div>

        <div className="panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h3 className="panel-title" style={{ marginBottom: 10 }}>Historical Pattern Intelligence</h3>
            <p style={{ fontSize: '0.85rem', color: '#e2e8f0', lineHeight: 1.55, margin: '0 0 10px' }}>
              {historyData?.frequently_affected_summary}
            </p>
            <p style={{ fontSize: '0.83rem', color: '#93c5fd', lineHeight: 1.55, margin: 0 }}>
              {historyData?.pattern_comparison}
            </p>
          </div>
          <div style={{ background: '#071022', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            Tip: Click any event row below to jump to its coordinates on the Satellite Map and compare current 72h weather
            against historical precipitation triggers.
          </div>
        </div>
      </div>

      {/* Timeline Table */}
      <div className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Chronological Disaster Timeline</h3>
        </div>
        <div className="table-wrap">
          <table className="tg-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Event & Damage Record</th>
                <th>Location</th>
                <th>Type</th>
                <th>Severity</th>
                <th>72h Rain</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((ev) => (
                <tr
                  key={ev.id}
                  className="clickable"
                  onClick={() => {
                    onSelectLocation(ev.latitude, ev.longitude, ev.location_name);
                    onNavigate('satellite');
                  }}
                >
                  <td className="mono" style={{ whiteSpace: 'nowrap', color: '#67e8f9' }}>{ev.event_date}</td>
                  <td>
                    <div style={{ fontWeight: 700, marginBottom: 3 }}>{ev.event_title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', maxWidth: 420 }}>{ev.damage_record}</div>
                  </td>
                  <td>
                    <div>{ev.location_name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{ev.region}, {ev.country}</div>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{ev.disaster_type.replace('_', ' ')}</td>
                  <td><RiskBadge category={ev.severity} /></td>
                  <td className="mono">{ev.rainfall_mm_72h ? `${ev.rainfall_mm_72h} mm` : 'N/A'}</td>
                  <td style={{ fontSize: '0.76rem' }}>
                    <a
                      href={ev.source_url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      style={{ color: '#38bdf8', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                    >
                      {ev.data_source} <ExternalLink size={11} />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
