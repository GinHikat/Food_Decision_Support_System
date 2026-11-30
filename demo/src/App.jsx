import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calculator,
  Clock,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Star,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import dssData from './data/dssData.json';
import RadarChart, { PALETTE_SLOTS } from './components/RadarChart';
import DecisionTable from './components/DecisionTable';
import RestaurantMenuModal from './components/RestaurantMenuModal';
import ScenarioDetailModal from './components/ScenarioDetailModal';
import {
  ALLERGEN_OPTIONS,
  COMBO_CRITERIA_META,
  CRITERIA_META,
  CUISINE_OPTIONS,
  DIETARY_OPTIONS,
  MEAL_TYPE_OPTIONS,
  evaluateDecisionMatrix,
  generateAndRankCombos,
} from './utils/dssEngine';

const QUICK_SCENARIOS = [
  { id: 'S001', label: 'Cặp đôi ăn tối · $65' },
  { id: 'S002', label: 'Trưa tiết kiệm 1 mình · $15' },
  { id: 'S003', label: 'Thuần chay Healthy · $12' },
  { id: 'S005', label: 'Tiệc nhóm 4 bạn · $150' },
  { id: 'S006', label: 'Nhóm 3 người ăn cay · $55' },
];

const QUICK_PRIORITIES = [
  {
    id: 'balanced',
    label: 'Cân bằng',
    weights: { wPrice: 20, wWait: 10, wCal: 15, wTaste: 15, wRating: 15, wPopular: 15, wPortion: 10 },
  },
  {
    id: 'cost',
    label: 'Tiết kiệm',
    weights: { wPrice: 40, wWait: 10, wCal: 10, wTaste: 10, wRating: 10, wPopular: 10, wPortion: 10 },
  },
  {
    id: 'bestseller',
    label: 'Best-seller',
    weights: { wPrice: 10, wWait: 10, wCal: 10, wTaste: 15, wRating: 15, wPopular: 35, wPortion: 5 },
  },
  {
    id: 'taste',
    label: 'Ăn ngon',
    weights: { wPrice: 10, wWait: 5, wCal: 10, wTaste: 30, wRating: 30, wPopular: 10, wPortion: 5 },
  },
  {
    id: 'healthy',
    label: 'Healthy',
    weights: { wPrice: 10, wWait: 10, wCal: 40, wTaste: 15, wRating: 10, wPopular: 5, wPortion: 10 },
  },
];

const DEFAULT_CONFIG = {
  sessionId: 'CUSTOM',
  priorityPreset: 'balanced',
  partySize: 2,
  budgetLimit: 55,
  maxWaitTime: 22,
  mealType: 'Dinner',
  dietaryPreference: 'Normal',
  allergies: [],
  dislikedIng: '',
  strictDisliked: false,
  favoriteCuisines: ['Italian', 'Southeast Asian'],
  weights: { ...QUICK_PRIORITIES[0].weights },
};

function mapPriorityToPreset(priority) {
  if (priority === 'Cost-Saving') return QUICK_PRIORITIES[1];
  if (priority === 'Healthy & Diet') return QUICK_PRIORITIES[4];
  return QUICK_PRIORITIES[3];
}

function formatFriendlySessionLabel(s) {
  const mealMap = { Breakfast: 'Sáng', Lunch: 'Trưa', Dinner: 'Tối', Snack: 'Ăn nhẹ' };
  const dietMap = {
    Normal: 'Bình thường',
    Veg: 'Ăn chay',
    Vegan: 'Thuần chay',
    Diet: 'Ăn kiêng',
    'Meat Lover': 'Thích thịt',
    'Spicy Lover': 'Thích cay',
  };
  return `${s.session_id} · ${s.party_size} người · Bữa ${mealMap[s.meal_type] || s.meal_type} · $${s.budget_limit} · ${dietMap[s.dietary_preference] || s.dietary_preference}`;
}

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [showCustomize, setShowCustomize] = useState(false);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [detailComboId, setDetailComboId] = useState(null);
  const [comboSort, setComboSort] = useState('topsis'); // 'topsis' | 'cost' | 'rating' | 'popular'
  const [checkedComboIds, setCheckedComboIds] = useState([]);
  const [bottomTab, setBottomTab] = useState('radar'); // 'radar' | 'formula'

  const handleLoadSession = (sessionId) => {
    if (sessionId === 'CUSTOM') {
      setConfig(DEFAULT_CONFIG);
      return;
    }
    const found = dssData.sessions.find((s) => s.session_id === sessionId);
    if (!found) return;

    const allergies =
      found.allergies && found.allergies !== 'None'
        ? found.allergies.split(',').map((a) => a.trim())
        : [];
    const favoriteCuisines =
      found.favorite_cuisines && found.favorite_cuisines !== 'None'
        ? found.favorite_cuisines.split(',').map((c) => c.trim())
        : [];

    const preset = mapPriorityToPreset(found.priority);

    setConfig({
      sessionId: found.session_id,
      priorityPreset: preset.id,
      partySize: Number(found.party_size),
      budgetLimit: Number(found.budget_limit),
      maxWaitTime: Number(found.max_wait_time),
      mealType: found.meal_type,
      dietaryPreference: found.dietary_preference,
      allergies,
      dislikedIng: found.disliked_ing === 'None' ? '' : found.disliked_ing,
      strictDisliked: false,
      favoriteCuisines,
      weights: { ...preset.weights },
    });
  };

  const applyPriorityPreset = (preset) => {
    setConfig((prev) => ({
      ...prev,
      sessionId: 'CUSTOM',
      priorityPreset: preset.id,
      weights: { ...preset.weights },
    }));
  };

  const toggleAllergy = (allergen) => {
    setConfig((prev) => ({
      ...prev,
      sessionId: 'CUSTOM',
      allergies: prev.allergies.includes(allergen)
        ? prev.allergies.filter((a) => a !== allergen)
        : [...prev.allergies, allergen],
    }));
  };

  const toggleCuisine = (cuisine) => {
    setConfig((prev) => ({
      ...prev,
      sessionId: 'CUSTOM',
      favoriteCuisines: prev.favoriteCuisines.includes(cuisine)
        ? prev.favoriteCuisines.filter((c) => c !== cuisine)
        : [...prev.favoriteCuisines, cuisine],
    }));
  };

  const updateWeight = (weightKey, val) => {
    setConfig((prev) => ({
      ...prev,
      sessionId: 'CUSTOM',
      priorityPreset: 'custom',
      weights: { ...prev.weights, [weightKey]: Number(val) },
    }));
  };

  const matrixResult = useMemo(
    () => evaluateDecisionMatrix(dssData.menu, config),
    [config]
  );

  const comboResult = useMemo(
    () => generateAndRankCombos(matrixResult, config),
    [matrixResult, config]
  );

  const sortedCombos = useMemo(() => {
    const list = [...comboResult.combos];
    if (comboSort === 'cost') {
      list.sort((a, b) => a.totalCost - b.totalCost || b.comboTopsisC - a.comboTopsisC);
    } else if (comboSort === 'rating') {
      list.sort((a, b) => b.avgRating - a.avgRating || b.comboTopsisC - a.comboTopsisC);
    } else if (comboSort === 'popular') {
      list.sort((a, b) => b.totalUnitsSold - a.totalUnitsSold || b.comboTopsisC - a.comboTopsisC);
    }
    return list;
  }, [comboResult.combos, comboSort]);

  // Default to checking Top 3 combos whenever the feasible combo list changes
  useEffect(() => {
    const top3 = sortedCombos.slice(0, 3).map((c) => c.comboId);
    setCheckedComboIds(top3);
  }, [sortedCombos]);

  const toggleCheckedCombo = (comboId) => {
    setCheckedComboIds((prev) => {
      if (prev.includes(comboId)) {
        return prev.filter((id) => id !== comboId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), comboId]; // keep at most 4 on Radar
      }
      return [...prev, comboId];
    });
  };

  const checkedCombos = useMemo(
    () =>
      checkedComboIds
        .map((id) => comboResult.combos.find((c) => c.comboId === id))
        .filter(Boolean),
    [checkedComboIds, comboResult.combos]
  );

  const activeDetailCombo = useMemo(
    () => comboResult.combos.find((c) => c.comboId === detailComboId) || null,
    [comboResult.combos, detailComboId]
  );

  // Highlight dishes of the #1 checked combo in the Stage-1 dish table
  const highlightedDishIds = useMemo(() => {
    const primary = checkedCombos[0];
    return new Set((primary?.items || []).map((d) => d.id));
  }, [checkedCombos]);

  const activeFilterCount =
    config.allergies.length +
    (config.dietaryPreference !== 'Normal' ? 1 : 0) +
    (config.dislikedIng.trim() ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#f4f8f5] text-[#13241c]">
      {/* Restrained Header */}
      <header className="border-b border-[#dce7df] bg-white">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#13241c]">
              Menu-DSS · Hệ Hỗ Trợ Ra Quyết Định Thực Đơn (Two-Stage TOPSIS)
            </h1>
            <p className="text-xs text-[#5c7266]">
              Tầng 1: HỘI + TOPSIS 39 món → Tầng 2: Sinh tổ hợp khả thi + Xếp hạng Combo để người dùng đối chiếu & lựa chọn
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowMenuModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e6f50] hover:bg-[#16593f] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Mở menu nhà hàng ({dssData.menu.length} món)
            </button>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#edf4ef] border border-[#d6e5db] text-xs font-mono text-[#1e6f50] tabular-nums">
              <Utensils className="w-3.5 h-3.5" />
              {matrixResult.valid.length}/{dssData.menu.length} món · {comboResult.totalFeasible} combo
            </span>
            <button
              type="button"
              onClick={() => setConfig(DEFAULT_CONFIG)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#dce7df] bg-white hover:bg-[#edf4ef] text-xs font-medium text-[#13241c] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#5c7266]" />
              Làm mới
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1520px] mx-auto px-4 sm:px-5 py-4 space-y-4">
        {/* COMPACT TOP COMMAND BAR */}
        <section className="bg-white border border-[#dce7df] rounded-xl px-4 py-3 space-y-3 shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#6b8075] mr-1">
              Phiên mẫu:
            </span>
            {QUICK_SCENARIOS.map((qs) => {
              const isActive = config.sessionId === qs.id;
              return (
                <button
                  key={qs.id}
                  type="button"
                  onClick={() => handleLoadSession(qs.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1e6f50] text-white border-[#1e6f50]'
                      : 'bg-[#f4f8f5] text-[#2c4237] border-[#dce7df] hover:border-[#1e6f50]'
                  }`}
                >
                  {qs.label}
                </button>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-[#edf4ef] grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            {/* Party Size */}
            <div className="md:col-span-2 flex items-center justify-between gap-2 bg-[#f4f8f5] border border-[#dce7df] rounded-lg px-2.5 py-1.5">
              <span className="text-xs text-[#475c51] flex items-center gap-1 font-medium">
                <Users className="w-3.5 h-3.5 text-[#1e6f50]" />
                Người
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      sessionId: 'CUSTOM',
                      partySize: Math.max(1, p.partySize - 1),
                    }))
                  }
                  className="w-5 h-5 rounded bg-white border border-[#cfe0d4] hover:bg-[#edf4ef] flex items-center justify-center cursor-pointer"
                  aria-label="Giảm số người"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-4 text-center font-mono text-xs font-bold tabular-nums">
                  {config.partySize}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({
                      ...p,
                      sessionId: 'CUSTOM',
                      partySize: Math.min(10, p.partySize + 1),
                    }))
                  }
                  className="w-5 h-5 rounded bg-white border border-[#cfe0d4] hover:bg-[#edf4ef] flex items-center justify-center cursor-pointer"
                  aria-label="Tăng số người"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Budget */}
            <div className="md:col-span-3 bg-[#f4f8f5] border border-[#dce7df] rounded-lg px-3 py-1.5">
              <div className="flex items-center justify-between text-[11px] mb-0.5">
                <span className="text-[#475c51] flex items-center gap-1 font-medium">
                  <Wallet className="w-3 h-3 text-[#d97724]" />
                  Ngân sách
                </span>
                <span className="font-mono font-bold text-[#13241c] tabular-nums">
                  ${config.budgetLimit}{' '}
                  <span className="text-[10px] font-normal text-[#6b8075]">
                    (${matrixResult.budgetPerPerson}/ng)
                  </span>
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={220}
                step={5}
                value={config.budgetLimit}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    sessionId: 'CUSTOM',
                    budgetLimit: Number(e.target.value),
                  }))
                }
                className="dss-slider"
              />
            </div>

            {/* 5 Quick Priority Modes */}
            <div className="md:col-span-5 flex flex-wrap items-center gap-1 bg-[#f4f8f5] border border-[#dce7df] rounded-lg p-1">
              {QUICK_PRIORITIES.map((pr) => {
                const active = config.priorityPreset === pr.id;
                return (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => applyPriorityPreset(pr)}
                    className={`flex-1 py-1 px-2 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#1e6f50] font-semibold border border-[#c6dccd]'
                        : 'text-[#475c51] hover:text-[#13241c] border border-transparent'
                    }`}
                  >
                    {pr.label}
                  </button>
                );
              })}
            </div>

            {/* Customize Toggle */}
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={() => setShowCustomize(!showCustomize)}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  showCustomize
                    ? 'bg-[#1e6f50] text-white border-[#1e6f50]'
                    : 'bg-white text-[#13241c] border-[#cfe0d4] hover:border-[#1e6f50]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Trọng số & Dị ứng</span>
                {activeFilterCount > 0 && (
                  <span
                    className={`px-1.5 rounded-full text-[10px] font-mono ${
                      showCustomize ? 'bg-white text-[#1e6f50]' : 'bg-[#d97724] text-white'
                    }`}
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Progressive Disclosure Panel */}
          {showCustomize && (
            <div className="pt-3 border-t border-[#dce7df] grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="space-y-2 bg-[#f4f8f5] border border-[#dce7df] rounded-lg p-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#13241c]">
                    Trọng số 7 tiêu chí (G1–G7)
                  </h3>
                  <span className="text-[10px] font-mono text-[#6b8075]">Σw = 100%</span>
                </div>
                {CRITERIA_META.map((c) => {
                  const pct = Math.round(matrixResult.normWeights[c.key] * 100);
                  return (
                    <div key={c.id}>
                      <div className="flex justify-between text-[11px] mb-0.5">
                        <span className="text-[#2c4237]">
                          <strong>{c.id}</strong> · {c.name}
                        </span>
                        <span className="font-mono font-semibold text-[#1e6f50]">{pct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={60}
                        step={5}
                        value={config.weights[c.weightKey]}
                        onChange={(e) => updateWeight(c.weightKey, e.target.value)}
                        className="dss-slider"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 bg-[#f4f8f5] border border-[#dce7df] rounded-lg p-3.5">
                <h3 className="text-xs font-semibold text-[#13241c]">
                  Ngữ cảnh & Chế độ ăn
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#6b8075] mb-1">Chế độ ăn</label>
                    <select
                      value={config.dietaryPreference}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          dietaryPreference: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#cfe0d4] bg-white px-2 py-1.5 text-xs focus:outline-none focus:border-[#1e6f50]"
                    >
                      {DIETARY_OPTIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6b8075] mb-1">Loại bữa</label>
                    <select
                      value={config.mealType}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          mealType: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#cfe0d4] bg-white px-2 py-1.5 text-xs focus:outline-none focus:border-[#1e6f50]"
                    >
                      {MEAL_TYPE_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#475c51] flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Thời gian chờ tối đa
                    </span>
                    <span className="font-mono font-semibold">{config.maxWaitTime} phút</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={config.maxWaitTime}
                    onChange={(e) =>
                      setConfig((p) => ({
                        ...p,
                        sessionId: 'CUSTOM',
                        maxWaitTime: Number(e.target.value),
                      }))
                    }
                    className="dss-slider"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-[#6b8075] mb-1">
                    Nạp 1 trong 30 phiên mẫu (customer_sessions_master.csv)
                  </label>
                  <select
                    value={config.sessionId}
                    onChange={(e) => handleLoadSession(e.target.value)}
                    className="w-full rounded-md border border-[#cfe0d4] bg-white px-2 py-1.5 text-xs focus:outline-none focus:border-[#1e6f50]"
                  >
                    <option value="CUSTOM">-- Đang tùy chỉnh thủ công --</option>
                    {dssData.sessions.map((s) => (
                      <option key={s.session_id} value={s.session_id}>
                        {formatFriendlySessionLabel(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3 bg-[#f4f8f5] border border-[#dce7df] rounded-lg p-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#13241c] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#d97724]" />
                    Dị ứng & Sở thích
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCustomize(false)}
                    className="text-[#6b8075] hover:text-[#13241c] cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <span className="block text-[11px] text-[#6b8075] mb-1">
                    Dị ứng (Lọc cứng HỘI):
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {ALLERGEN_OPTIONS.map((al) => {
                      const active = config.allergies.includes(al);
                      return (
                        <button
                          key={al}
                          type="button"
                          onClick={() => toggleAllergy(al)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#d97724] text-white border-[#d97724]'
                              : 'bg-white text-[#475c51] border-[#d5e3d9] hover:border-[#d97724]'
                          }`}
                        >
                          {al}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] text-[#6b8075] mb-1">
                    Ẩm thực yêu thích (G4):
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {CUISINE_OPTIONS.map((cu) => {
                      const active = config.favoriteCuisines.includes(cu);
                      return (
                        <button
                          key={cu}
                          type="button"
                          onClick={() => toggleCuisine(cu)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#1e6f50] text-white border-[#1e6f50]'
                              : 'bg-white text-[#475c51] border-[#d5e3d9] hover:border-[#1e6f50]'
                          }`}
                        >
                          {cu}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Nguyên liệu không thích (vd: mushrooms, garlic)"
                  value={config.dislikedIng}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      sessionId: 'CUSTOM',
                      dislikedIng: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[#cfe0d4] bg-white px-2.5 py-1.5 text-xs placeholder-[#7d9387] focus:outline-none focus:border-[#1e6f50]"
                />
              </div>
            </div>
          )}
        </section>

        {/* 50 / 50 SPLIT WORKBENCH */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT 50%: STAGE 1 (39x7) & STAGE 2 (COMBOSx5) DECISION TABLE */}
          <div className="xl:col-span-6">
            <DecisionTable
              matrixResult={matrixResult}
              comboResult={comboResult}
              highlightedDishIds={highlightedDishIds}
              checkedComboIds={checkedComboIds}
            />
          </div>

          {/* RIGHT 50%: RANKED COMBO LIST (#1..#M) + CHECKBOX-DRIVEN RADAR CHART */}
          <div className="xl:col-span-6 space-y-4">
            {sortedCombos.length === 0 ? (
              <div className="bg-white border border-[#dce7df] rounded-xl p-8 text-center">
                <AlertTriangle className="w-7 h-7 text-[#d97724] mx-auto mb-2" />
                <h2 className="text-sm font-semibold text-[#13241c]">
                  Không sinh được tổ hợp thực đơn nào thỏa mãn toàn bộ ràng buộc
                </h2>
                <p className="text-xs text-[#5c7266] mt-1">
                  Hãy nới lỏng dị ứng, chế độ ăn hoặc tăng ngân sách / thời gian chờ tối đa.
                </p>
                <button
                  type="button"
                  onClick={() => setConfig(DEFAULT_CONFIG)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1e6f50] text-white text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <>
                {/* 1. RANKED COMBO LIST (Output cuối cùng là Rank theo Combo!) */}
                <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                  <div className="px-4 py-2.5 border-b border-[#dce7df] bg-[#f8fbf9] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-[#13241c]">
                        Bảng Xếp Hạng Combo Đề Xuất ({comboResult.totalFeasible} tổ hợp khả thi)
                      </h2>
                      <p className="text-[11px] text-[#6b8075]">
                        Tích chọn tối đa 4 combo để đối chiếu trên Radar · Nhấn vào dòng để xem chi tiết
                      </p>
                    </div>

                    <div className="flex items-center gap-1 bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px]">
                      {[
                        { id: 'topsis', label: 'TOPSIS' },
                        { id: 'cost', label: 'Rẻ nhất' },
                        { id: 'rating', label: 'Rating' },
                        { id: 'popular', label: 'Best-seller' },
                      ].map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setComboSort(s.id)}
                          className={`px-2 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                            comboSort === s.id
                              ? 'bg-white text-[#1e6f50] font-semibold'
                              : 'text-[#475c51] hover:text-[#13241c]'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Compact Scrollable Ranked Rows (Top 20 Combos) */}
                  <div className="overflow-y-auto max-h-[340px] divide-y divide-[#edf4ef]">
                    {sortedCombos.slice(0, 20).map((cb, idx) => {
                      const checkIdx = checkedComboIds.indexOf(cb.comboId);
                      const isChecked = checkIdx !== -1;
                      const slotColor = isChecked
                        ? PALETTE_SLOTS[checkIdx % PALETTE_SLOTS.length].stroke
                        : null;
                      const dishNames = cb.items.map((d) => d.dish_name).join(' + ');

                      return (
                        <div
                          key={cb.comboId}
                          className={`px-3.5 py-2 flex items-center justify-between gap-2.5 text-xs transition-colors tabular-nums ${
                            isChecked ? 'bg-[#f4f9f6]' : 'hover:bg-[#f8fbf9]'
                          }`}
                        >
                          {/* Checkbox + Rank + Dish Summary */}
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleCheckedCombo(cb.comboId)}
                              className="w-3.5 h-3.5 cursor-pointer shrink-0"
                              style={{ accentColor: slotColor || '#1e6f50' }}
                              aria-label={`Chọn Combo #${cb.comboRank} để so sánh`}
                            />
                            <span
                              className="w-7 font-mono text-[11px] font-bold shrink-0"
                              style={{ color: slotColor || '#6b8075' }}
                            >
                              #{idx + 1}
                            </span>

                            <button
                              type="button"
                              onClick={() => setDetailComboId(cb.comboId)}
                              className="min-w-0 flex-1 text-left cursor-pointer group"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="font-semibold text-[#13241c] group-hover:text-[#1e6f50] truncate"
                                  title={dishNames}
                                >
                                  {dishNames}
                                </span>
                                {cb.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="shrink-0 px-1.5 py-0 rounded text-[9px] font-semibold bg-[#edf4ef] text-[#1e6f50] border border-[#d6e5db]"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="text-[10px] text-[#6b8075] flex items-center gap-1.5 mt-0.5">
                                <span>{cb.items.length} món</span>
                                <span>·</span>
                                <span>{cb.kcalPerPerson} kcal/ng</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <Star className="w-2.5 h-2.5 text-[#d97724] fill-[#d97724]" />
                                  {cb.avgRating}
                                </span>
                                <span>·</span>
                                <span>{cb.maxPrepTime}p</span>
                              </div>
                            </button>
                          </div>

                          {/* Right Metrics: Price + Score Bar + C_k* + Eye Icon */}
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-mono font-semibold text-[#13241c] w-14 text-right">
                              ${cb.totalCost.toFixed(2)}
                            </span>
                            <div className="w-16 hidden sm:block">
                              <div className="h-1.5 w-full rounded-full bg-[#edf4ef] overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.round(cb.comboTopsisC * 100)}%`,
                                    backgroundColor: slotColor || '#1e6f50',
                                  }}
                                />
                              </div>
                            </div>
                            <span className="w-10 text-right font-mono font-bold text-[#1e6f50]">
                              {cb.comboTopsisC.toFixed(3)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setDetailComboId(cb.comboId)}
                              className="p-1 rounded text-[#6b8075] hover:bg-[#edf4ef] hover:text-[#13241c] cursor-pointer"
                              title="Xem chi tiết combo"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                {/* 2. BOTTOM TAB PANEL: RADAR FOR CHECKED COMBOS vs. 2-STAGE FORMULAS */}
                <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                  <div className="px-4 py-2 border-b border-[#dce7df] bg-[#f8fbf9] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setBottomTab('radar')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          bottomTab === 'radar'
                            ? 'bg-[#1e6f50] text-white'
                            : 'text-[#475c51] hover:bg-[#edf4ef]'
                        }`}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        Radar đối chiếu ({checkedCombos.length} combo)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBottomTab('formula')}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          bottomTab === 'formula'
                            ? 'bg-[#1e6f50] text-white'
                            : 'text-[#475c51] hover:bg-[#edf4ef]'
                        }`}
                      >
                        <Calculator className="w-3.5 h-3.5" />
                        Công thức 2 Tầng
                      </button>
                    </div>
                    {matrixResult.spearmanRho !== null && (
                      <span className="text-[11px] font-mono text-[#5c7266]">
                        ρ(TOPSIS,WSM) = {matrixResult.spearmanRho.toFixed(3)}
                      </span>
                    )}
                  </div>

                  {bottomTab === 'radar' ? (
                    <div className="p-4">
                      <RadarChart combos={checkedCombos} />
                    </div>
                  ) : (
                    <div className="p-4 space-y-3 text-xs max-h-[340px] overflow-y-auto">
                      <p className="text-[#475c51] leading-relaxed">
                        <strong>Tầng 1 (Món lẻ 39×7):</strong> Lọc cứng HỘI → chuẩn hóa{' '}
                        <span className="font-mono text-[#13241c]">rᵢⱼ ∈ [0, 1]</span> → TOPSIS{' '}
                        <span className="font-mono text-[#13241c]">Cᵢ*</span> để lấy Top-K mỗi danh mục.{' '}
                        <strong>Tầng 2 (Tổ hợp Combo):</strong> Sinh tổ hợp thỏa ngân sách & khẩu phần → TOPSIS 5 tiêu chí{' '}
                        <span className="font-mono text-[#13241c]">K1–K5</span> → xếp hạng toàn bộ combo khả thi.
                      </p>

                      <div className="overflow-x-auto rounded-lg border border-[#dce7df]">
                        <table className="w-full text-[11px] border-collapse tabular-nums">
                          <thead>
                            <tr className="bg-[#f4f8f5] border-b border-[#dce7df] text-[#5c7266]">
                              <th className="py-1.5 px-2 text-left">Tiêu chí Tầng 2</th>
                              <th className="py-1.5 px-2 text-left">Công thức cấp Combo [0–1]</th>
                              <th className="py-1.5 px-2 text-right">wₖ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#edf4ef]">
                            {COMBO_CRITERIA_META.map((c) => (
                              <tr key={c.id}>
                                <td className="py-1.5 px-2 font-semibold text-[#13241c] whitespace-nowrap">
                                  {c.id} · {c.name}
                                </td>
                                <td className="py-1.5 px-2 font-mono text-[10px] text-[#475c51]">
                                  {c.formula}
                                </td>
                                <td className="py-1.5 px-2 text-right font-mono font-semibold text-[#1e6f50]">
                                  {(comboResult.comboWeights[c.key] * 100).toFixed(0)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Modals */}
      <RestaurantMenuModal
        isOpen={showMenuModal}
        onClose={() => setShowMenuModal(false)}
        menu={dssData.menu}
      />

      <ScenarioDetailModal
        scenario={activeDetailCombo}
        config={config}
        onClose={() => setDetailComboId(null)}
      />
    </div>
  );
}
