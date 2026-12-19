import React, { useState } from 'react';

const AXES = [
  { key: 'cost', label: 'K1 Giá tiền', angleDeg: -90 },
  { key: 'nutrition', label: 'K2 Calo', angleDeg: -18 },
  { key: 'quality', label: 'K3 Chất lượng', angleDeg: 54 },
  { key: 'diversity', label: 'K4 Đa dạng', angleDeg: 126 },
  { key: 'popular', label: 'K5 Phổ biến', angleDeg: 198 },
];

export const PALETTE_SLOTS = [
  {
    stroke: '#1e6f50',
    fill: 'rgba(30, 111, 80, 0.14)',
    fillActive: 'rgba(30, 111, 80, 0.28)',
    badgeBg: '#e6f4ed',
  },
  {
    stroke: '#d97724',
    fill: 'rgba(217, 119, 36, 0.13)',
    fillActive: 'rgba(217, 119, 36, 0.26)',
    badgeBg: '#fdf1e6',
  },
  {
    stroke: '#1d6a8a',
    fill: 'rgba(29, 106, 138, 0.13)',
    fillActive: 'rgba(29, 106, 138, 0.26)',
    badgeBg: '#e6f2f7',
  },
  {
    stroke: '#7c3a6b',
    fill: 'rgba(124, 58, 107, 0.13)',
    fillActive: 'rgba(124, 58, 107, 0.26)',
    badgeBg: '#f5ecf3',
  },
];

function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export default function RadarChart({ combos }) {
  const [hoveredId, setHoveredId] = useState(null);

  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 100;
  const levels = [20, 40, 60, 80, 100];

  if (!combos || combos.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#6b8075]">
        Tích chọn 1–4 combo trong danh sách xếp hạng ở trên để so sánh trên Biểu đồ Radar.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {/* Legend Pills */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2 mb-2">
        {combos.map((cb, idx) => {
          const st = PALETTE_SLOTS[idx % PALETTE_SLOTS.length];
          const isFocused = hoveredId === cb.comboId;
          const isDimmed = hoveredId && !isFocused;
          return (
            <button
              key={cb.comboId}
              type="button"
              onMouseEnter={() => setHoveredId(cb.comboId)}
              onMouseLeave={() => setHoveredId(null)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-opacity cursor-pointer ${
                isDimmed ? 'opacity-40' : 'opacity-100'
              }`}
              style={{
                borderColor: isFocused ? st.stroke : '#dce7df',
                backgroundColor: isFocused ? st.badgeBg : '#ffffff',
                color: '#13241c',
              }}
            >
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: st.stroke }}
              />
              <span>
                #{cb.comboRank} (${cb.totalCost.toFixed(2)})
              </span>
            </button>
          );
        })}
      </div>

      {/* SVG Radar */}
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[320px] h-auto overflow-visible"
        role="img"
        aria-label="Biểu đồ Radar so sánh các combo đã chọn"
      >
        {levels.map((lvl) => {
          const r = (lvl / 100) * maxRadius;
          const pts = AXES.map((ax) => {
            const p = polarToCartesian(cx, cy, r, ax.angleDeg);
            return `${p.x},${p.y}`;
          }).join(' ');
          return (
            <g key={lvl}>
              <polygon
                points={pts}
                fill={lvl === 100 ? '#f8fbf9' : 'none'}
                stroke={lvl === 100 ? '#c4d7ca' : '#dce7df'}
                strokeWidth={lvl === 100 ? '1.1' : '0.85'}
                strokeDasharray={lvl === 100 ? undefined : '3,3'}
              />
              <text
                x={cx + 4}
                y={cy - r + 9}
                fontSize="8.5"
                fill="#6b8075"
                fontFamily="JetBrains Mono, monospace"
              >
                {lvl}
              </text>
            </g>
          );
        })}

        {AXES.map((ax) => {
          const end = polarToCartesian(cx, cy, maxRadius, ax.angleDeg);
          const labelPos = polarToCartesian(cx, cy, maxRadius + 20, ax.angleDeg);
          let textAnchor = 'middle';
          if (Math.cos((ax.angleDeg * Math.PI) / 180) > 0.25) textAnchor = 'start';
          if (Math.cos((ax.angleDeg * Math.PI) / 180) < -0.25) textAnchor = 'end';

          return (
            <g key={ax.key}>
              <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="#cfe0d4" strokeWidth="1" />
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor={textAnchor}
                fontSize="10.5"
                fontWeight="600"
                fill="#13241c"
              >
                {ax.label}
              </text>
            </g>
          );
        })}

        {combos.map((cb, idx) => {
          const st = PALETTE_SLOTS[idx % PALETTE_SLOTS.length];
          const isFocused = hoveredId === cb.comboId;
          const isDimmed = hoveredId && !isFocused;

          const points = AXES.map((ax) => {
            const val = cb.radar[ax.key] || 0;
            const r = (val / 100) * maxRadius;
            return polarToCartesian(cx, cy, r, ax.angleDeg);
          });

          const polyString = points.map((p) => `${p.x},${p.y}`).join(' ');

          return (
            <g
              key={cb.comboId}
              className="radar-polygon"
              style={{ opacity: isDimmed ? 0.18 : 1 }}
              onMouseEnter={() => setHoveredId(cb.comboId)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <polygon
                points={polyString}
                fill={isFocused ? st.fillActive : st.fill}
                stroke={st.stroke}
                strokeWidth={isFocused ? '2.4' : '1.8'}
                strokeLinejoin="round"
              />
              {points.map((p, aIdx) => (
                <g key={AXES[aIdx].key}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isFocused ? 4 : 3}
                    fill={st.stroke}
                    stroke="#ffffff"
                    strokeWidth="1.4"
                  />
                  {isFocused && (
                    <text
                      x={p.x}
                      y={p.y - 8}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill={st.stroke}
                    >
                      {cb.radar[AXES[aIdx].key]}
                    </text>
                  )}
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      {/* Numeric Radar Table */}
      <div className="w-full mt-3 overflow-x-auto">
        <table className="w-full text-[11px] border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-[#dce7df] text-[#6b8075]">
              <th className="py-1.5 text-left font-medium">Trục đánh giá</th>
              {combos.map((cb, idx) => (
                <th
                  key={cb.comboId}
                  className="py-1.5 text-right font-semibold"
                  style={{ color: PALETTE_SLOTS[idx % PALETTE_SLOTS.length].stroke }}
                >
                  Combo #{cb.comboRank}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {AXES.map((ax) => (
              <tr key={ax.key} className="border-b border-[#edf4ef]">
                <td className="py-1 text-[#475c51]">{ax.label}</td>
                {combos.map((cb) => (
                  <td key={cb.comboId} className="py-1 text-right font-mono text-[#13241c]">
                    {cb.radar[ax.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
