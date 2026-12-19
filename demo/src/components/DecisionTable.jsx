import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { COMBO_CRITERIA_META, CRITERIA_META } from '../utils/dssEngine';

function getCellTint(val, isEligible = true) {
  if (!isEligible) return '';
  if (val >= 0.78) return 'bg-[#eaf5ef] text-[#14533a] font-semibold';
  if (val >= 0.45) return 'text-[#2c4237]';
  return 'bg-[#fdf4ec] text-[#9a4a16]';
}

export default function DecisionTable({
  matrixResult,
  comboResult,
  highlightedDishIds,
  checkedComboIds,
  stageTab: controlledStageTab,
  onStageChange,
}) {
  const [internalStageTab, setInternalStageTab] = useState('dish'); // 'dish' | 'combo'
  const stageTab = controlledStageTab ?? internalStageTab;
  const setStageTab = onStageChange ?? setInternalStageTab;
  const [viewMode, setViewMode] = useState('r'); // 'r' | 'v' | 'scores'
  const [dishFilter, setDishFilter] = useState('all'); // 'all' | 'valid' | 'excluded'
  const [hoveredCriterion, setHoveredCriterion] = useState(null);

  const { allRows, valid, excluded, normWeights, targetKcal, budgetPerPerson } = matrixResult;
  const { combos, comboWeights } = comboResult;

  const visibleDishRows =
    dishFilter === 'valid' ? valid : dishFilter === 'excluded' ? excluded : allRows;

  return (
    <section className="bg-white border border-[#dce7df] rounded-xl flex flex-col overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
      {/* Header: Stage 1 / Stage 2 Switch + View Mode */}
      <div className="px-4 py-3 border-b border-[#dce7df] bg-[#f8fbf9] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px]">
          <button
            type="button"
            onClick={() => {
              setStageTab('dish');
              setHoveredCriterion(null);
            }}
            className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
              stageTab === 'dish'
                ? 'bg-[#1e6f50] text-white'
                : 'text-[#475c51] hover:text-[#13241c]'
            }`}
          >
            Tầng 1: {allRows.length} Món × 7 TC
          </button>
          <button
            type="button"
            onClick={() => {
              setStageTab('combo');
              setHoveredCriterion(null);
            }}
            className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
              stageTab === 'combo'
                ? 'bg-[#1e6f50] text-white'
                : 'text-[#475c51] hover:text-[#13241c]'
            }`}
          >
            Tầng 2: {combos.length} Combo × 5 TC
          </button>
        </div>

        <div className="flex items-center gap-1 bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px]">
          {[
            { id: 'r', label: 'rᵢⱼ [0–1]' },
            { id: 'v', label: 'vᵢⱼ (×w)' },
            { id: 'scores', label: stageTab === 'dish' ? 'TOPSIS/WSM' : 'S⁺ / S⁻' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === m.id
                  ? 'bg-white text-[#1e6f50] font-semibold'
                  : 'text-[#475c51] hover:text-[#13241c]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Formula Readout Strip + Dish Eligibility Filter */}
      <div className="px-4 py-2 border-b border-[#edf4ef] bg-[#fcfefd] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475c51] min-h-[32px]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Info className="w-3.5 h-3.5 text-[#1e6f50] shrink-0" />
          {hoveredCriterion ? (
            <div className="truncate">
              <strong className="text-[#13241c]">
                {hoveredCriterion.id} — {hoveredCriterion.name}
              </strong>{' '}
              <span className="font-mono text-[#1e6f50]">{hoveredCriterion.formula}</span> ·{' '}
              <span className="font-mono">
                w ={' '}
                {(
                  (stageTab === 'dish'
                    ? normWeights[hoveredCriterion.key]
                    : comboWeights[hoveredCriterion.key]) * 100
                ).toFixed(0)}
                %
              </span>
            </div>
          ) : stageTab === 'dish' ? (
            <span className="text-[#6b8075] truncate">
              {valid.length} đạt HỘI / {excluded.length} bị loại · B = ${budgetPerPerson}/ng, x₀ = {targetKcal} kcal · Di chuột vào G1–G7 xem công thức.
            </span>
          ) : (
            <span className="text-[#6b8075] truncate">
              Hiển thị Top 30/{combos.length} Combo khả thi chấm bằng TOPSIS Tầng 2 · Di chuột vào K1–K5 xem công thức.
            </span>
          )}
        </div>

        {stageTab === 'dish' && (
          <div className="flex items-center gap-1 text-[10px]">
            {[
              { id: 'all', label: `Tất cả (${allRows.length})` },
              { id: 'valid', label: `Đạt (${valid.length})` },
              { id: 'excluded', label: `Loại (${excluded.length})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setDishFilter(f.id)}
                className={`px-2 py-0.5 rounded border font-medium cursor-pointer transition-colors ${
                  dishFilter === f.id
                    ? 'bg-[#1e6f50] text-white border-[#1e6f50]'
                    : 'bg-white text-[#475c51] border-[#d6e5db] hover:border-[#1e6f50]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Scrollable Matrix */}
      <div className="overflow-auto max-h-[670px]">
        {stageTab === 'dish' ? (
          <table className="w-full text-[11px] border-collapse tabular-nums">
            <thead className="sticky top-0 z-10 bg-[#f4f8f5] border-b border-[#dce7df] text-[#475c51]">
              <tr>
                <th className="py-2 pl-3 pr-1.5 text-left font-semibold w-8">#</th>
                <th className="py-2 px-2 text-left font-semibold min-w-[135px]">Món ăn (Aᵢ)</th>
                {viewMode !== 'scores' ? (
                  CRITERIA_META.map((c) => (
                    <th
                      key={c.id}
                      onMouseEnter={() => setHoveredCriterion(c)}
                      onMouseLeave={() => setHoveredCriterion(null)}
                      className="py-2 px-1.5 text-right font-semibold cursor-help hover:text-[#1e6f50] whitespace-nowrap"
                    >
                      <div>{c.id}</div>
                      <div className="text-[9px] font-mono font-normal text-[#6b8075]">
                        {(normWeights[c.key] * 100).toFixed(0)}%
                      </div>
                    </th>
                  ))
                ) : (
                  <>
                    <th className="py-2 px-2 text-right font-semibold">Sᵢ* (A⁺)</th>
                    <th className="py-2 px-2 text-right font-semibold">Sᵢ⁻ (A⁻)</th>
                    <th className="py-2 px-2 text-right font-semibold">WSM (dᵢ)</th>
                    <th className="py-2 px-2 text-right font-semibold">Hạng WSM</th>
                  </>
                )}
                <th className="py-2 pl-2 pr-3 text-right font-bold text-[#13241c] whitespace-nowrap">
                  Cᵢ*
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf4ef]">
              {visibleDishRows.map((row) => {
                const inFocusedCombo = highlightedDishIds?.has(row.id);

                if (!row.isEligible) {
                  return (
                    <tr key={row.id} className="bg-[#fbf8f6] text-[#8a7c72]">
                      <td className="py-1.5 pl-3 pr-1.5 font-mono">--</td>
                      <td className="py-1.5 px-2 font-medium line-through truncate max-w-[150px]" title={row.dish_name}>
                        {row.dish_name}
                      </td>
                      {viewMode !== 'scores' ? (
                        CRITERIA_META.map((c) => (
                          <td key={c.id} className="py-1.5 px-1.5 text-right font-mono opacity-60">
                            {viewMode === 'r' ? row.r[c.key].toFixed(2) : row.v[c.key].toFixed(3)}
                          </td>
                        ))
                      ) : (
                        <td colSpan={4} className="py-1.5 px-2 text-right italic text-[#b45309]">
                          Loại tại tầng HỘI
                        </td>
                      )}
                      <td
                        className="py-1.5 pl-2 pr-3 text-right text-[10px] font-medium text-[#c2410c]"
                        title={row.excludeReasons.join(' · ')}
                      >
                        <div className="flex flex-wrap justify-end gap-1">
                          {row.excludeReasons.map((reason, rIdx) => (
                            <span
                              key={rIdx}
                              className="px-1.5 py-0 rounded bg-[#fdebe2] border border-[#f5cbb5] whitespace-nowrap"
                            >
                              {reason}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      inFocusedCombo ? 'bg-[#f1f8f4]' : 'hover:bg-[#f8fbf9]'
                    }`}
                  >
                    <td className="py-1.5 pl-3 pr-1.5 font-mono text-[#6b8075]">
                      {row.topsisRank}
                    </td>
                    <td className="py-1.5 px-2 max-w-[155px]">
                      <div className="flex items-center gap-1.5">
                        {inFocusedCombo && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#1e6f50] shrink-0" />
                        )}
                        <span
                          className="font-medium text-[#13241c] truncate"
                          title={`${row.dish_name} ($${row.selling_price.toFixed(2)} · ${row.category})`}
                        >
                          {row.dish_name}
                        </span>
                      </div>
                    </td>

                    {viewMode !== 'scores' ? (
                      CRITERIA_META.map((c) => {
                        const val = viewMode === 'r' ? row.r[c.key] : row.v[c.key];
                        const tint = viewMode === 'r' ? getCellTint(val, true) : 'text-[#2c4237]';
                        return (
                          <td key={c.id} className={`py-1.5 px-1.5 text-right font-mono ${tint}`}>
                            {viewMode === 'r' ? val.toFixed(2) : val.toFixed(3)}
                          </td>
                        );
                      })
                    ) : (
                      <>
                        <td className="py-1.5 px-2 text-right font-mono text-[#5c7266]">
                          {row.dPlus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[#5c7266]">
                          {row.dMinus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[#13241c]">
                          {row.wsmScore.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[#6b8075]">
                          #{row.wsmRank}
                        </td>
                      </>
                    )}

                    <td className="py-1.5 pl-2 pr-3 text-right font-mono font-bold text-[#1e6f50]">
                      {row.topsisC.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* STAGE 2 COMBO DECISION MATRIX (Top 30 Feasible Combos x 5 Criteria K1..K5) */
          <table className="w-full text-[11px] border-collapse tabular-nums">
            <thead className="sticky top-0 z-10 bg-[#f4f8f5] border-b border-[#dce7df] text-[#475c51]">
              <tr>
                <th className="py-2 pl-3 pr-1.5 text-left font-semibold w-8">#</th>
                <th className="py-2 px-2 text-left font-semibold min-w-[155px]">Tổ hợp Combo (Sₖ)</th>
                {viewMode !== 'scores' ? (
                  COMBO_CRITERIA_META.map((c) => (
                    <th
                      key={c.id}
                      onMouseEnter={() => setHoveredCriterion(c)}
                      onMouseLeave={() => setHoveredCriterion(null)}
                      className="py-2 px-1.5 text-right font-semibold cursor-help hover:text-[#1e6f50] whitespace-nowrap"
                    >
                      <div>{c.id}</div>
                      <div className="text-[9px] font-mono font-normal text-[#6b8075]">
                        {(comboWeights[c.key] * 100).toFixed(0)}%
                      </div>
                    </th>
                  ))
                ) : (
                  <>
                    <th className="py-2 px-2 text-right font-semibold">Sₖ* (A⁺)</th>
                    <th className="py-2 px-2 text-right font-semibold">Sₖ⁻ (A⁻)</th>
                    <th className="py-2 px-2 text-right font-semibold">Tổng ($)</th>
                  </>
                )}
                <th className="py-2 pl-2 pr-3 text-right font-bold text-[#13241c] whitespace-nowrap">
                  Cₖ*
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf4ef]">
              {combos.slice(0, 30).map((cb) => {
                const isChecked = checkedComboIds?.includes(cb.comboId);
                const preview = cb.items.map((d) => d.dish_name).join(' + ');
                return (
                  <tr
                    key={cb.comboId}
                    className={isChecked ? 'bg-[#f1f8f4]' : 'hover:bg-[#f8fbf9]'}
                  >
                    <td className="py-1.5 pl-3 pr-1.5 font-mono text-[#6b8075]">
                      {cb.comboRank}
                    </td>
                    <td className="py-1.5 px-2 max-w-[190px]">
                      <div className="truncate font-medium text-[#13241c]" title={preview}>
                        {preview}
                      </div>
                    </td>
                    {viewMode !== 'scores' ? (
                      COMBO_CRITERIA_META.map((c) => {
                        const val = viewMode === 'r' ? cb.r[c.key] : cb.v[c.key];
                        const tint = viewMode === 'r' ? getCellTint(val, true) : 'text-[#2c4237]';
                        return (
                          <td key={c.id} className={`py-1.5 px-1.5 text-right font-mono ${tint}`}>
                            {viewMode === 'r' ? val.toFixed(2) : val.toFixed(3)}
                          </td>
                        );
                      })
                    ) : (
                      <>
                        <td className="py-1.5 px-2 text-right font-mono text-[#5c7266]">
                          {cb.dPlus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[#5c7266]">
                          {cb.dMinus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-[#13241c]">
                          ${cb.totalCost.toFixed(2)}
                        </td>
                      </>
                    )}
                    <td className="py-1.5 pl-2 pr-3 text-right font-mono font-bold text-[#1e6f50]">
                      {cb.comboTopsisC.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
