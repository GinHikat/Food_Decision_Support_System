import React, { useState } from 'react';
import { Info } from 'lucide-react';
import Segmented from './Segmented';
import { labelReason } from '../utils/labels';
import { COMBO_CRITERIA_META, CRITERIA_META } from '../utils/dssEngine';

function getCellTint(val, isEligible = true) {
  if (!isEligible) return '';
  if (val >= 0.78) return 'bg-brand-tint text-brand-dark font-semibold';
  if (val >= 0.45) return 'text-ink';
  return 'text-ink-3';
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
    <section className="bg-white border border-line rounded-xl flex flex-col overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
      {/* Header: Stage 1 / Stage 2 Switch + View Mode */}
      <div className="px-4 py-3 border-b border-line bg-panel flex flex-wrap items-center justify-between gap-2">
        <Segmented
          strong
          label="Tầng quyết định"
          value={stageTab}
          onChange={(stage) => {
            setStageTab(stage);
            setHoveredCriterion(null);
          }}
          options={[
            { id: 'dish', label: `Tầng 1: ${allRows.length} món × 7 TC` },
            { id: 'combo', label: `Tầng 2: ${combos.length} combo × 5 TC` },
          ]}
        />

        <Segmented
          label="Giá trị hiển thị"
          value={viewMode}
          onChange={setViewMode}
          options={[
            { id: 'r', label: 'rᵢⱼ [0–1]' },
            { id: 'v', label: 'vᵢⱼ (×w)' },
            { id: 'scores', label: stageTab === 'dish' ? 'TOPSIS/WSM' : 'S⁺ / S⁻' },
          ]}
        />
      </div>

      {/* Formula Readout Strip + Dish Eligibility Filter */}
      <div className="px-4 py-2 border-b border-mist bg-panel flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2 min-h-[32px]">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Info className="w-3.5 h-3.5 text-brand shrink-0" />
          {hoveredCriterion ? (
            <div>
              <strong className="text-ink">
                {hoveredCriterion.id} — {hoveredCriterion.name}
              </strong>{' '}
              <span className="font-mono text-brand">{hoveredCriterion.formula}</span> ·{' '}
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
            <span className="text-ink-3">
              {valid.length} đạt HỘI / {excluded.length} bị loại · B = ${budgetPerPerson}/ng, x₀ = {targetKcal} kcal · Chọn G1–G7 để xem công thức.
            </span>
          ) : (
            <span className="text-ink-3">
              Hiển thị Top 30/{combos.length} Combo khả thi chấm bằng TOPSIS Tầng 2 · Chọn K1–K5 để xem công thức.
            </span>
          )}
        </div>

        {stageTab === 'dish' && (
          <Segmented
            label="Lọc món"
            value={dishFilter}
            onChange={setDishFilter}
            options={[
              { id: 'all', label: `Tất cả (${allRows.length})` },
              { id: 'valid', label: `Đạt (${valid.length})` },
              { id: 'excluded', label: `Loại (${excluded.length})` },
            ]}
          />
        )}
      </div>

      {/* Scrollable Matrix */}
      <div role="region" aria-label="Ma trận quyết định" tabIndex={0} className="overflow-auto max-h-[670px]">
        {stageTab === 'dish' ? (
          <table className="w-full text-xs border-collapse tabular-nums">
            <thead className="sticky top-0 z-10 bg-canvas border-b border-line text-ink-2">
              <tr>
                <th className="py-2 pl-3 pr-1.5 text-left font-semibold w-8">#</th>
                <th className="py-2 px-2 text-left font-semibold min-w-[135px]">Món ăn (Aᵢ)</th>
                {viewMode !== 'scores' ? (
                  CRITERIA_META.map((c) => (
                    <th
                      key={c.id}
                      onMouseEnter={() => setHoveredCriterion(c)}
                      onMouseLeave={() => setHoveredCriterion(null)}
                      className="py-2 px-1.5 text-right font-semibold cursor-help hover:text-brand whitespace-nowrap"
                    >
                      <button
                        type="button"
                        aria-label={`${c.id} ${c.name}: xem công thức`}
                        onFocus={() => setHoveredCriterion(c)}
                        onClick={() => setHoveredCriterion(c)}
                        className="min-w-6 min-h-6 font-semibold text-right cursor-help"
                      >
                        {c.id}
                      </button>
                      <div className="text-[11px] font-mono font-normal text-ink-3">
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
                <th className="py-2 pl-2 pr-3 text-right font-bold text-ink whitespace-nowrap">
                  Cᵢ*
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {visibleDishRows.map((row) => {
                const inFocusedCombo = highlightedDishIds?.has(row.id);

                if (!row.isEligible) {
                  return (
                    <tr key={row.id} className="bg-amber-tint text-ink-3">
                      <td className="py-1.5 pl-3 pr-1.5 font-mono">--</td>
                      <td className="py-1.5 px-2 font-medium line-through truncate max-w-[150px]" title={row.dish_name}>
                        {row.dish_name}
                      </td>
                      {viewMode !== 'scores' ? (
                        CRITERIA_META.map((c) => (
                          <td key={c.id} className="py-1.5 px-1.5 text-right font-mono">
                            {viewMode === 'r' ? row.r[c.key].toFixed(2) : row.v[c.key].toFixed(3)}
                          </td>
                        ))
                      ) : (
                        <td colSpan={4} className="py-1.5 px-2 text-right italic text-amber-ink">
                          Loại tại tầng HỘI
                        </td>
                      )}
                      <td
                        className="py-1.5 pl-2 pr-3 text-right text-[11px] font-medium text-danger"
                        title={row.excludeReasons.map(labelReason).join(' · ')}
                      >
                        <div className="flex flex-wrap justify-end gap-1">
                          {row.excludeReasons.map((reason, rIdx) => (
                            <span
                              key={rIdx}
                              className="px-1.5 py-0 rounded bg-danger-tint border border-danger-line whitespace-nowrap"
                            >
                              {labelReason(reason)}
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
                      inFocusedCombo ? 'bg-selected' : 'hover:bg-panel'
                    }`}
                  >
                    <td className="py-1.5 pl-3 pr-1.5 font-mono text-ink-3">
                      {row.topsisRank}
                    </td>
                    <td className="py-1.5 px-2 max-w-[155px]">
                      <div className="flex items-center gap-1.5">
                        {inFocusedCombo && (
                          <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                        )}
                        <span
                          className="font-medium text-ink truncate"
                          title={`${row.dish_name} ($${row.selling_price.toFixed(2)} · ${row.category})`}
                        >
                          {row.dish_name}
                        </span>
                      </div>
                    </td>

                    {viewMode !== 'scores' ? (
                      CRITERIA_META.map((c) => {
                        const val = viewMode === 'r' ? row.r[c.key] : row.v[c.key];
                        const tint = viewMode === 'r' ? getCellTint(val, true) : 'text-ink';
                        return (
                          <td key={c.id} className={`py-1.5 px-1.5 text-right font-mono ${tint}`}>
                            {viewMode === 'r' ? val.toFixed(2) : val.toFixed(3)}
                          </td>
                        );
                      })
                    ) : (
                      <>
                        <td className="py-1.5 px-2 text-right font-mono text-ink-3">
                          {row.dPlus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-ink-3">
                          {row.dMinus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-ink">
                          {row.wsmScore.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-ink-3">
                          #{row.wsmRank}
                        </td>
                      </>
                    )}

                    <td className="py-1.5 pl-2 pr-3 text-right font-mono font-bold text-brand">
                      {row.topsisC.toFixed(3)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* STAGE 2 COMBO DECISION MATRIX (Top 30 Feasible Combos x 5 Criteria K1..K5) */
          <table className="w-full text-xs border-collapse tabular-nums">
            <thead className="sticky top-0 z-10 bg-canvas border-b border-line text-ink-2">
              <tr>
                <th className="py-2 pl-3 pr-1.5 text-left font-semibold w-8">#</th>
                <th className="py-2 px-2 text-left font-semibold min-w-[155px]">Tổ hợp Combo (Sₖ)</th>
                {viewMode !== 'scores' ? (
                  COMBO_CRITERIA_META.map((c) => (
                    <th
                      key={c.id}
                      onMouseEnter={() => setHoveredCriterion(c)}
                      onMouseLeave={() => setHoveredCriterion(null)}
                      className="py-2 px-1.5 text-right font-semibold cursor-help hover:text-brand whitespace-nowrap"
                    >
                      <button
                        type="button"
                        aria-label={`${c.id} ${c.name}: xem công thức`}
                        onFocus={() => setHoveredCriterion(c)}
                        onClick={() => setHoveredCriterion(c)}
                        className="min-w-6 min-h-6 font-semibold text-right cursor-help"
                      >
                        {c.id}
                      </button>
                      <div className="text-[11px] font-mono font-normal text-ink-3">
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
                <th className="py-2 pl-2 pr-3 text-right font-bold text-ink whitespace-nowrap">
                  Cₖ*
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {combos.slice(0, 30).map((cb) => {
                const isChecked = checkedComboIds?.includes(cb.comboId);
                const preview = cb.items.map((d) => d.dish_name).join(' + ');
                return (
                  <tr
                    key={cb.comboId}
                    className={isChecked ? 'bg-selected' : 'hover:bg-panel'}
                  >
                    <td className="py-1.5 pl-3 pr-1.5 font-mono text-ink-3">
                      {cb.comboRank}
                    </td>
                    <td className="py-1.5 px-2 max-w-[190px]">
                      <div className="truncate font-medium text-ink" title={preview}>
                        {preview}
                      </div>
                    </td>
                    {viewMode !== 'scores' ? (
                      COMBO_CRITERIA_META.map((c) => {
                        const val = viewMode === 'r' ? cb.r[c.key] : cb.v[c.key];
                        const tint = viewMode === 'r' ? getCellTint(val, true) : 'text-ink';
                        return (
                          <td key={c.id} className={`py-1.5 px-1.5 text-right font-mono ${tint}`}>
                            {viewMode === 'r' ? val.toFixed(2) : val.toFixed(3)}
                          </td>
                        );
                      })
                    ) : (
                      <>
                        <td className="py-1.5 px-2 text-right font-mono text-ink-3">
                          {cb.dPlus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-ink-3">
                          {cb.dMinus.toFixed(3)}
                        </td>
                        <td className="py-1.5 px-2 text-right font-mono text-ink">
                          ${cb.totalCost.toFixed(2)}
                        </td>
                      </>
                    )}
                    <td className="py-1.5 pl-2 pr-3 text-right font-mono font-bold text-brand">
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
