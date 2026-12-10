import React, { useState } from 'react';

/**
 * Interactive SVG Donut / Pie Chart
 */
export function DonutChart({ title, subtitle, data, centerLabel, centerValue }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const total = data.reduce((sum, d) => sum + Number(d.value || 0), 0);
  const radius = 64;
  const strokeWidth = 24;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>{title}</h3>
        {subtitle && <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>{subtitle}</p>}
      </div>

      {total === 0 ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32, color: '#94a3b8', fontSize: '0.85rem' }}>
          No data available yet.
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap', flex: 1 }}>
          {/* SVG Donut */}
          <div style={{ position: 'relative', width: 170, height: 170, margin: '0 auto', flexShrink: 0 }}>
            <svg width="170" height="170" viewBox="0 0 170 170" style={{ transform: 'rotate(-90deg)' }}>
              <circle
                cx="85"
                cy="85"
                r={radius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth={strokeWidth}
              />
              {data.map((slice, idx) => {
                const val = Number(slice.value || 0);
                if (val <= 0) return null;
                const percent = val / total;
                const dashArray = `${percent * circumference} ${circumference}`;
                const dashOffset = -cumulativePercent * circumference;
                cumulativePercent += percent;

                const isHovered = hoveredIdx === idx;
                return (
                  <circle
                    key={slice.label}
                    cx="85"
                    cy="85"
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isHovered ? strokeWidth + 5 : strokeWidth}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-width 0.15s ease, opacity 0.15s ease', cursor: 'pointer', opacity: hoveredIdx !== null && !isHovered ? 0.55 : 1 }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                );
              })}
            </svg>

            {/* Center Label */}
            <div style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
              textAlign: 'center',
              padding: 12
            }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.1 }}>
                {hoveredIdx !== null ? data[hoveredIdx].formattedValue || data[hoveredIdx].value : centerValue}
              </div>
              <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: 3, fontWeight: 500 }}>
                {hoveredIdx !== null ? data[hoveredIdx].label : centerLabel}
              </div>
            </div>
          </div>

          {/* Interactive Legend */}
          <div style={{ flex: 1, minWidth: 160, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {data.map((slice, idx) => {
              const pct = total > 0 ? ((Number(slice.value || 0) / total) * 100).toFixed(1) : '0.0';
              const isHovered = hoveredIdx === idx;
              return (
                <div
                  key={slice.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: isHovered ? '#f8fafc' : 'transparent',
                    cursor: 'pointer',
                    transition: 'background 0.15s'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: slice.color, flexShrink: 0 }} />
                    <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#334155' }}>{slice.label}</span>
                  </div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a' }}>
                    {slice.formattedValue || slice.value} <span style={{ color: '#94a3b8', fontWeight: 400 }}>({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal Bar Chart for Category Valuation / Stock Analysis
 */
export function HorizontalBarChart({ title, subtitle, data, valuePrefix = '₹', barColor = '#2563eb' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const maxVal = Math.max(...data.map(d => Number(d.value || 0)), 1);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>{title}</h3>
        {subtitle && <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: 2 }}>{subtitle}</p>}
      </div>

      {data.length === 0 ? (
        <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>
          No category data available.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {data.map((item, idx) => {
            const val = Number(item.value || 0);
            const widthPct = Math.max((val / maxVal) * 100, val > 0 ? 3 : 0);
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={item.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'default' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
                  <span style={{ fontWeight: isHovered ? 600 : 500, color: '#1e293b' }}>{item.label}</span>
                  <span style={{ fontWeight: 600, color: '#0f172a' }}>
                    {valuePrefix}{val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                    {item.subLabel && <span style={{ color: '#64748b', fontWeight: 400, marginLeft: 6 }}>({item.subLabel})</span>}
                  </span>
                </div>
                <div style={{
                  width: '100%',
                  height: 9,
                  background: '#f1f5f9',
                  borderRadius: 999,
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${widthPct}%`,
                    height: '100%',
                    background: item.color || barColor,
                    borderRadius: 999,
                    opacity: hoveredIdx !== null && !isHovered ? 0.6 : 1,
                    transition: 'width 0.3s ease, opacity 0.15s ease'
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
