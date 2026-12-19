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
    <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#dce7df] bg-[#f8fbf9] flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[#13241c]">
          Trọng số ưu tiên (G1–G7)
        </h2>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleEqualize}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[#cfe0d4] bg-white hover:bg-[#edf4ef] text-[11px] text-[#1e6f50] font-semibold cursor-pointer transition-colors"
          >
            <Equal className="w-3 h-3" />
            Chia đều
          </button>
          <span className="px-2 py-0.5 rounded-full bg-[#edf4ef] border border-[#d6e5db] font-mono text-[11px] font-semibold text-[#1e6f50]">
            Σw = 100%
          </span>
        </div>
      </div>

      {/* 100% Stacked Distribution Bar */}
      <div className="px-4 pt-3 pb-2 border-b border-[#edf4ef] space-y-2">
        <div
          className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#edf4ef] border border-[#d6e5db]"
          role="img"
          aria-label="Thanh phân bổ trọng số 7 tiêu chí"
        >
          {CRITERIA_META.map((c) => {
            const pct = normalizedPctMap[c.weightKey] || 0;
            if (pct <= 0) return null;
            return (
              <div
                key={c.id}
                style={{ width: `${pct}%`, backgroundColor: c.color }}
                title={`${c.id} ${c.name}: ${pct}%`}
                className="h-full transition-all duration-200 border-r border-white/40 last:border-r-0"
              />
            );
          })}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CRITERIA_META.map((c) => {
            const pct = normalizedPctMap[c.weightKey] || 0;
            return (
              <span
                key={c.id}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f4f8f5] border border-[#e3ede6] text-[10px] font-mono text-[#2c4237]"
                title={c.name}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: c.color }}
                />
                <span>{c.shortLabel.split(' ')[0]}</span>
                <strong className="text-[#13241c]">{pct}%</strong>
              </span>
            );
          })}
        </div>
      </div>

      {/* Sliders Only */}
      <div className="p-4 space-y-2">
        {CRITERIA_META.map((c) => {
          const pct = normalizedPctMap[c.weightKey] || 0;
          return (
            <div
              key={c.id}
              className="bg-[#f8fbf9] border border-[#e3ede6] rounded-lg px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="font-semibold text-[#13241c] truncate">
                    {c.id} · {c.name}
                  </span>
                </div>
                <span className="font-mono font-bold text-[#1e6f50] shrink-0">
                  {pct}%
                </span>
              </div>
              <input
                type="range"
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
