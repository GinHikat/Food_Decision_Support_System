import React, { useMemo } from 'react';
import { Equal } from 'lucide-react';
import {
  CRITERIA_META,
  adjustLockedWeights,
  distributeToHundred,
} from '../utils/dssEngine';

export default function WeightSelector({
  normWeights,
  onChangeWeights,
  presets = [],
  activePresetId,
}) {
  const normalizedPctMap = useMemo(() => {
    const raw = {};
    for (const c of CRITERIA_META) {
      raw[c.weightKey] = normWeights[c.key] || 0;
    }
    return distributeToHundred(raw, CRITERIA_META.map((c) => c.weightKey));
  }, [normWeights]);

  const handleSliderChange = (weightKey, val) => {
    const next = adjustLockedWeights(normalizedPctMap, weightKey, val, []);
    onChangeWeights(next, 'custom');
  };

  const handleEqualize = () => {
    const keys = CRITERIA_META.map((c) => c.weightKey);
    const equalRaw = {};
    keys.forEach((k) => {
      equalRaw[k] = 1;
    });
    onChangeWeights(distributeToHundred(equalRaw, keys), 'custom');
  };

  return (
    <section>
      {/* Header */}
      <div className="px-4 py-3 border-b border-line bg-panel flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">
          Trọng số ưu tiên (G1–G7)
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleEqualize}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-line-strong bg-white hover:bg-mist text-xs text-brand font-semibold cursor-pointer transition-colors"
          >
            <Equal className="w-3 h-3" />
            Chia đều
          </button>
          <span className="px-2 py-0.5 rounded-full bg-mist border border-line-strong font-mono text-xs font-semibold text-brand">
            Σw = 100%
          </span>
        </div>
      </div>

      {/* Quick Priority Presets (Table 4) */}
      {presets.length > 0 && (
        <div className="px-4 pt-3 pb-2.5 border-b border-mist space-y-2">
          <div className="text-xs font-medium text-ink-3">
            Chọn nhanh chế độ ưu tiên (tự động đặt trọng số):
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {presets.map((p) => {
              const isActive = activePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onChangeWeights(p.weights, p.id)}
                  title={p.desc}
                  className={`text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-brand-tint border-brand text-brand-dark'
                      : 'bg-panel border-line text-ink hover:border-brand-line'
                  }`}
                >
                  <span className="block text-xs font-semibold truncate">{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sliders Only */}
      <div className="p-4 grid sm:grid-cols-2 gap-x-8 gap-y-2">
        {CRITERIA_META.map((c) => {
          const pct = normalizedPctMap[c.weightKey] || 0;
          return (
            <div
              key={c.id}
              className="py-0.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="font-semibold text-ink truncate">
                    {c.id} · {c.name}
                  </span>
                </div>
                <span className="font-mono font-bold text-brand shrink-0">
                  {pct}%
                </span>
              </div>
              <input
                type="range"
                aria-label={`${c.id} ${c.name}`}
                aria-valuetext={`${pct}%`}
                min={0}
                max={80}
                step={1}
                value={pct}
                onChange={(e) => handleSliderChange(c.weightKey, e.target.value)}
                className="dss-slider"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
