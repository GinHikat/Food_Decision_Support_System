import React from 'react';
import {
  Clock,
  Flame,
  ShieldAlert,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import Dialog from './Dialog';
import { PALETTE_SLOTS } from './RadarChart';
import { labelList, labelOf } from '../utils/labels';

export default function ScenarioDetailModal({ scenario, config, onClose }) {
  const style = PALETTE_SLOTS[0];

  return (
    <Dialog labelledBy="combo-title" onClose={onClose} className="max-w-3xl max-h-[88dvh]">
        {/* Header */}
        <div
          className="px-6 py-4 border-b border-line flex items-start justify-between gap-4"
          style={{ backgroundColor: style.badgeBg }}
        >
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="combo-title" className="text-lg font-bold text-ink">{scenario.title}</h2>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-white"
                style={{ color: style.stroke }}
              >
                TOPSIS Cₖ* = {scenario.comboTopsisC?.toFixed(3)}
              </span>
              {scenario.tags?.map((t) => (
                <span
                  key={t}
                  className="px-2 py-0.5 rounded text-xs font-semibold bg-white text-ink border border-line-strong"
                >
                  {t}
                </span>
              ))}
            </div>
            <p className="text-xs text-ink-2 mt-1">{scenario.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-9 pointer-coarse:min-w-11 inline-flex items-center justify-center p-1.5 rounded-lg bg-white/80 text-ink-2 hover:bg-white hover:text-ink cursor-pointer"
            aria-label="Đóng chi tiết thực đơn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary KPI Bar */}
        <div className="px-6 py-3.5 bg-panel border-b border-line grid grid-cols-2 sm:grid-cols-4 gap-3 text-center tabular-nums">
          <div className="bg-white border border-line rounded-lg py-2 px-3">
            <div className="text-xs text-ink-3">Tổng tiền / Ngân sách</div>
            <div className="text-sm font-mono font-bold text-ink mt-0.5">
              ${scenario.totalCost.toFixed(2)}{' '}
              <span className="text-xs font-normal text-ink-3">
                ({scenario.budgetUsedPct}%)
              </span>
            </div>
          </div>
          <div className="bg-white border border-line rounded-lg py-2 px-3">
            <div className="text-xs text-ink-3">Năng lượng / người</div>
            <div className="text-sm font-mono font-bold text-ink mt-0.5">
              {scenario.kcalPerPerson} kcal
            </div>
          </div>
          <div className="bg-white border border-line rounded-lg py-2 px-3">
            <div className="text-xs text-ink-3">Đánh giá TB</div>
            <div className="text-sm font-mono font-bold text-ink mt-0.5">
              {scenario.avgRating} / 5.0
            </div>
          </div>
          <div className="bg-white border border-line rounded-lg py-2 px-3">
            <div className="text-xs text-ink-3">Chờ tối đa / Khẩu phần</div>
            <div className="text-sm font-mono font-bold text-ink mt-0.5">
              {scenario.maxPrepTime}p · {scenario.totalServings} phần
            </div>
          </div>
        </div>

        {/* Full Dish List */}
        <div role="region" aria-label="Các món trong combo" tabIndex={0} className="p-4 sm:p-6 overflow-y-auto space-y-3 bg-canvas">
          <h3 className="text-xs font-semibold text-ink-2">
            Chi tiết {scenario.items.length} món trong tổ hợp (cho {config.partySize} người)
          </h3>

          {scenario.items.map((dish, idx) => (
            <div
              key={dish.id}
              className="bg-white border border-line rounded-xl p-4 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-xs font-mono text-ink-3">#{idx + 1}</span>
                    <h4 className="text-sm font-bold text-ink">{dish.dish_name}</h4>
                    <span className="px-2 py-0.5 rounded bg-canvas text-xs text-ink-2">
                      {labelOf(dish.category)}
                    </span>
                  </div>
                  <div className="text-xs text-ink-3 mt-0.5 flex flex-wrap gap-x-2">
                    <span>Ẩm thực: {labelOf(dish.cuisine_type)}</span>
                    <span>·</span>
                    <span>Loại: {labelOf(dish.food_type)}</span>
                    {dish.spice_level && dish.spice_level !== 'None' && (
                      <>
                        <span>·</span>
                        <span>Độ cay: {labelOf(dish.spice_level)}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0 font-mono">
                  <div className="text-sm font-bold text-brand">
                    ${dish.selling_price.toFixed(2)}
                  </div>
                  <div className="text-xs text-ink-3">
                    Tầng 1: {dish.topsisC?.toFixed(3)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-mono text-ink-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas">
                  <Flame className="w-3 h-3 text-amber" />
                  {dish.calories} kcal (No {dish.satiety_score}/5)
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas">
                  <Users className="w-3 h-3 text-brand" />
                  {dish.serving_size} người
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas">
                  <Clock className="w-3 h-3 text-sea" />
                  {dish.prep_time_min} phút
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas">
                  <Star className="w-3 h-3 text-amber fill-amber" />
                  {dish.customer_rating}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-canvas">
                  <TrendingUp className="w-3 h-3 text-plum" />
                  {dish.units_sold} lượt gọi
                </span>
              </div>

              <p className="text-xs text-ink-2">
                <span className="font-semibold text-ink">Nguyên liệu: </span>
                {dish.ingredients}
              </p>

              {dish.allergens && dish.allergens !== 'None' && (
                <p className="text-xs text-danger flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3 shrink-0" />
                  <span>Lưu ý dị ứng: {labelList(dish.allergens)}</span>
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-line bg-white flex items-center justify-between">
          <span className="text-xs text-ink-2">
            Đa dạng: <strong>{scenario.uniqueCategories}</strong> nhóm món ·{' '}
            <strong>{scenario.uniqueCuisines}</strong> nền ẩm thực
          </span>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 px-4 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-dark cursor-pointer"
          >
            Đóng chi tiết
          </button>
        </div>
    </Dialog>
  );
}
