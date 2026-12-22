import React, { useState } from 'react';

const COMBO_AXES = [
  { key: 'cost', label: 'K1 Giá tiền', angleDeg: -90 },
  { key: 'nutrition', label: 'K2 Calo', angleDeg: -18 },
  { key: 'quality', label: 'K3 Chất lượng', angleDeg: 54 },
  { key: 'diversity', label: 'K4 Đa dạng', angleDeg: 126 },
  { key: 'popular', label: 'K5 Phổ biến', angleDeg: 198 },
];

const DISH_AXES = [
  { key: 'price', label: 'G1 Giá', angleDeg: -90 },
  { key: 'wait', label: 'G2 Chờ', angleDeg: -90 + (360 / 7) * 1 },
  { key: 'cal', label: 'G3 Calo', angleDeg: -90 + (360 / 7) * 2 },
  { key: 'taste', label: 'G4 Khẩu vị', angleDeg: -90 + (360 / 7) * 3 },
  { key: 'rating', label: 'G5 Rating', angleDeg: -90 + (360 / 7) * 4 },
  { key: 'popular', label: 'G6 Phổ biến', angleDeg: -90 + (360 / 7) * 5 },
  { key: 'portion', label: 'G7 Khẩu phần', angleDeg: -90 + (360 / 7) * 6 },
];

// Series colours (checked for colour-blind separation); line patterns are the backup cue.
export const PALETTE_SLOTS = [
  {
    stroke: '#2a78d6',
    ink: '#1c5cab',
    dash: '0',
    fill: 'rgba(42, 120, 214, 0.08)',
    fillActive: 'rgba(42, 120, 214, 0.22)',
    badgeBg: '#f4f4f4',
  },
  {
    stroke: '#eb6834',
    ink: '#a8431a',
    dash: '8 4',
    fill: 'rgba(235, 104, 52, 0.08)',
    fillActive: 'rgba(235, 104, 52, 0.22)',
    badgeBg: '#f4f4f4',
  },
  {
    stroke: '#1baf7a',
    ink: '#0f7350',
    dash: '2 3',
    fill: 'rgba(27, 175, 122, 0.08)',
    fillActive: 'rgba(27, 175, 122, 0.22)',
    badgeBg: '#f4f4f4',
  },
  {
    stroke: '#4a3aa7',
    ink: '#4a3aa7',
    dash: '10 3 2 3',
    fill: 'rgba(74, 58, 167, 0.08)',
    fillActive: 'rgba(74, 58, 167, 0.22)',
    badgeBg: '#f4f4f4',
  },
];

function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

export default function RadarChart({ mode = 'combo', combos = [], dishes = [] }) {
  const [hoveredId, setHoveredId] = useState(null);

  const isDishMode = mode === 'dish';
  const axes = isDishMode ? DISH_AXES : COMBO_AXES;

  const items = isDishMode
    ? dishes.map((d) => ({
        id: d.id,
        pillLabel: `#${d.topsisRank} ${d.dish_name}`,
        colLabel: `#${d.topsisRank} ${d.dish_name}`,
        scores: {
          price: Math.round((d.r?.r_price || 0) * 100),
          wait: Math.round((d.r?.r_wait || 0) * 100),
          cal: Math.round((d.r?.r_cal || 0) * 100),
          taste: Math.round((d.r?.r_taste || 0) * 100),
          rating: Math.round((d.r?.r_rating || 0) * 100),
          popular: Math.round((d.r?.r_popular || 0) * 100),
          portion: Math.round((d.r?.r_portion || 0) * 100),
        },
      }))
    : combos.map((cb) => ({
        id: cb.comboId,
        pillLabel: `#${cb.comboRank} ($${cb.totalCost.toFixed(2)})`,
        colLabel: `Combo #${cb.comboRank}`,
        scores: cb.radar || {},
      }));

  const size = 340;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 102;
  // Outermost first: its fill would otherwise paint over the inner rings.
  const levels = [100, 80, 60, 40, 20];

  if (!items || items.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-ink-3">
        {isDishMode
          ? 'Chọn 1–4 món trong bảng xếp hạng món lẻ ở trên để so sánh trên radar G1–G7.'
          : 'Chọn 1–4 combo trong bảng xếp hạng ở trên để so sánh trên radar K1–K5.'}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {/* Legend Pills */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2 mb-2">
        {items.map((item, idx) => {
          const st = PALETTE_SLOTS[idx % PALETTE_SLOTS.length];
          const isFocused = hoveredId === item.id;
          const isDimmed = hoveredId && !isFocused;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-opacity cursor-pointer ${
                isDimmed ? 'opacity-40' : 'opacity-100'
              }`}
              style={{
                borderColor: isFocused ? st.stroke : 'var(--color-line)',
                backgroundColor: isFocused ? st.badgeBg : '#ffffff',
                color: 'var(--color-ink)',
              }}
            >
              <span
                className="w-2 h-2 rounded-full inline-block shrink-0"
                style={{ backgroundColor: st.stroke }}
              />
              <span className="truncate max-w-[160px]">{item.pillLabel}</span>
            </button>
          );
        })}
      </div>

      {/* SVG Radar */}
      <svg
        viewBox={`0 36 ${size} 256`}
        className="w-full max-w-[340px] h-auto overflow-visible"
        role="img"
        aria-label={
          isDishMode
            ? 'Biểu đồ Radar 7 tiêu chí so sánh các món ăn đã chọn'
            : 'Biểu đồ Radar 5 tiêu chí so sánh các combo đã chọn'
        }
      >
        {levels.map((lvl) => {
          const r = (lvl / 100) * maxRadius;
          const pts = axes.map((ax) => {
            const p = polarToCartesian(cx, cy, r, ax.angleDeg);
            return `${p.x},${p.y}`;
          }).join(' ');
          return (
            <g key={lvl}>
              <polygon
                points={pts}
                fill={lvl === 100 ? 'var(--color-panel)' : 'none'}
                stroke={lvl === 100 ? 'var(--color-ring)' : 'var(--color-line-strong)'}
                strokeWidth={lvl === 100 ? '1.1' : '0.85'}
                strokeDasharray={lvl === 100 ? undefined : '3,3'}
              />
              <text
                x={cx + 4}
                y={cy - r + 9}
                fontSize="9.5"
                fill="var(--color-ink-3)"
                fontFamily="JetBrains Mono, monospace"
              >
                {lvl}
              </text>
            </g>
          );
        })}

        {axes.map((ax) => {
          const end = polarToCartesian(cx, cy, maxRadius, ax.angleDeg);
          const labelPos = polarToCartesian(cx, cy, maxRadius + 20, ax.angleDeg);
          let textAnchor = 'middle';
          if (Math.cos((ax.angleDeg * Math.PI) / 180) > 0.22) textAnchor = 'start';
          if (Math.cos((ax.angleDeg * Math.PI) / 180) < -0.22) textAnchor = 'end';

          return (
            <g key={ax.key}>
              <line x1={cx} y1={cy} x2={end.x} y2={end.y} stroke="var(--color-line-strong)" strokeWidth="1" />
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor={textAnchor}
                fontSize="10.5"
                fontWeight="600"
                fill="var(--color-ink)"
              >
                {ax.label}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const st = PALETTE_SLOTS[idx % PALETTE_SLOTS.length];
          const isFocused = hoveredId === item.id;
          const isDimmed = hoveredId && !isFocused;

          const points = axes.map((ax) => {
            const val = item.scores[ax.key] || 0;
            const r = (val / 100) * maxRadius;
            return polarToCartesian(cx, cy, r, ax.angleDeg);
          });

          const polyString = points.map((p) => `${p.x},${p.y}`).join(' ');

          return (
            <g
              key={item.id}
              className="radar-polygon"
              style={{ opacity: isDimmed ? 0.18 : 1 }}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <polygon
                points={polyString}
                fill={isFocused ? st.fillActive : st.fill}
                stroke={st.stroke}
                strokeWidth={isFocused ? '2.4' : '1.8'}
                strokeLinejoin="round"
                strokeDasharray={st.dash}
              />
              {points.map((p, aIdx) => (
                <g key={axes[aIdx].key}>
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
                      fill={st.ink}
                    >
                      {item.scores[axes[aIdx].key]}
                    </text>
                  )}
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      {/* Numeric Radar Table */}
      <div role="region" aria-label="Điểm từng trục" tabIndex={0} className="w-full mt-3 overflow-x-auto">
        <table className="w-full text-xs border-collapse tabular-nums">
          <thead>
            <tr className="border-b border-line text-ink-3">
              <th className="py-1.5 text-left font-medium">Trục đánh giá</th>
              {items.map((item, idx) => (
                <th
                  key={item.id}
                  className="py-1.5 pl-4 text-right align-bottom font-semibold"
                  style={{ color: PALETTE_SLOTS[idx % PALETTE_SLOTS.length].ink }}
                  title={item.colLabel}
                >
                  {item.colLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {axes.map((ax) => (
              <tr key={ax.key} className="border-b border-mist">
                <td className="py-1 text-ink-2 whitespace-nowrap">{ax.label}</td>
                {items.map((item) => (
                  <td key={item.id} className="py-1 pl-4 text-right font-mono text-ink">
                    {item.scores[ax.key]}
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
