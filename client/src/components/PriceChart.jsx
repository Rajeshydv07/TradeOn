import React from 'react';

export default function PriceChart({ data = [], positive = true }) {
  if (!data.length) {
    return (
      <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
        No chart data available
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const pad = 16;
  const prices = data.map((d) => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;

  const points = data.map((d, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (width - pad * 2);
    const y = height - pad - ((d.price - min) / range) * (height - pad * 2);
    return `${x},${y}`;
  });

  const color = positive ? '#10b981' : '#ef4444';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 220, display: 'block' }}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        points={points.join(' ')}
      />
    </svg>
  );
}
