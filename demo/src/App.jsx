import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Table2,
  TrendingUp,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react';
import dssData from './data/dssData.json';
import RadarChart, { PALETTE_SLOTS } from './components/RadarChart';
import DecisionTable from './components/DecisionTable';
import RestaurantMenuModal from './components/RestaurantMenuModal';
import ScenarioDetailModal from './components/ScenarioDetailModal';
import WeightSelector from './components/WeightSelector';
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
  { id: 'S002', label: 'Trưa 1 mình · $15' },
  { id: 'S003', label: 'Thuần chay · $12' },
  { id: 'S005', label: 'Tiệc nhóm 4 bạn · $150' },
  { id: 'S006', label: 'Nhóm 3 người cay · $55' },
];

const QUICK_PRIORITIES = [
  {
    id: 'balanced',
    label: 'Cân bằng tổng thể',
    focusTag: 'Đa tiêu chí',
    desc: 'Phân bổ hài hòa giữa giá, khẩu vị, đánh giá và calo.',
    weights: { wPrice: 20, wWait: 10, wCal: 15, wTaste: 15, wRating: 15, wPopular: 15, wPortion: 10 },
  },
  {
    id: 'cost',
    label: 'Ưu tiên Tiết kiệm',
    focusTag: 'Giá 40%',
    desc: 'Tối ưu chi phí trên ngân sách mỗi người.',
    weights: { wPrice: 40, wWait: 10, wCal: 10, wTaste: 10, wRating: 10, wPopular: 10, wPortion: 10 },
  },
  {
    id: 'bestseller',
    label: 'Món Best-seller',
    focusTag: 'Phổ biến 35%',
    desc: 'Ưu tiên các món bán chạy và được gọi nhiều nhất.',
    weights: { wPrice: 10, wWait: 10, wCal: 10, wTaste: 15, wRating: 15, wPopular: 35, wPortion: 5 },
  },
  {
    id: 'taste',
    label: 'Ưu tiên Ăn ngon',
    focusTag: 'Gu & Sao 60%',
    desc: 'Tập trung vào khẩu vị hợp gu và điểm rating cao.',
    weights: { wPrice: 10, wWait: 5, wCal: 10, wTaste: 30, wRating: 30, wPopular: 10, wPortion: 5 },
  },
  {
    id: 'healthy',
    label: 'Healthy & Calo',
    focusTag: 'Calo 40%',
    desc: 'Giữ năng lượng khẩu phần sát mức mục tiêu x₀.',
    weights: { wPrice: 10, wWait: 10, wCal: 40, wTaste: 15, wRating: 10, wPopular: 5, wPortion: 10 },
  },
];

const CATEGORY_SHORT = {
  Appetizer: 'Khai vị',
  'Main Course': 'Món chính',
  Beverage: 'Đồ uống',
  Dessert: 'Tráng miệng',
};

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
  customComboWeights: null,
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
  const [workspaceTab, setWorkspaceTab] = useState('recommend'); // 'recommend' | 'inspector'
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(true);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [detailComboId, setDetailComboId] = useState(null);
  const [comboSort, setComboSort] = useState('topsis'); // 'topsis' | 'cost' | 'rating' | 'popular'
  const [showAllCombos, setShowAllCombos] = useState(false);
  const [dishCategoryFilter, setDishCategoryFilter] = useState('all'); // 'all' | 'Main Course' | 'Appetizer' | 'Beverage' | 'Dessert'
  const [showAllDishes, setShowAllDishes] = useState(false);
  const [checkedComboIds, setCheckedComboIds] = useState([]);
  const [checkedDishIds, setCheckedDishIds] = useState([]);
  const [rankingView, setRankingView] = useState('combo'); // 'combo' | 'dish'
  const [radarMode, setRadarMode] = useState('combo'); // 'combo' | 'dish'
  const [inspectorStage, setInspectorStage] = useState('dish'); // 'dish' | 'combo'

  // Track previous TOPSIS rank by stable comboSignature so user sees ▲/▼ changes when tweaking weights
  const rankHistoryRef = useRef({ key: '', curr: new Map(), prev: new Map() });

  const handleLoadSession = (sessionId) => {
    if (sessionId === 'CUSTOM') {
      setConfig(DEFAULT_CONFIG);
      setCheckedComboIds([]);
      setCheckedDishIds([]);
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
      customComboWeights: null,
    });
    setCheckedComboIds([]);
    setCheckedDishIds([]);
  };

  const handleChangeWeights = (nextWeights, presetId = 'custom') => {
    setConfig((prev) => ({
      ...prev,
      sessionId: 'CUSTOM',
      priorityPreset: presetId,
      weights: { ...nextWeights },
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

  const matrixResult = useMemo(
    () => evaluateDecisionMatrix(dssData.menu, config),
    [config]
  );

  const comboResult = useMemo(
    () => generateAndRankCombos(matrixResult, config),
    [matrixResult, config]
  );

  // Update rank history snapshot idempotently when TOPSIS rankings change
  const rankSnapshotKey = useMemo(
    () => comboResult.combos.map((c) => `${c.comboSignature}:${c.comboRank}`).join('|'),
    [comboResult.combos]
  );

  const prevRankMap = useMemo(() => {
    if (rankHistoryRef.current.key !== rankSnapshotKey) {
      const nextCurr = new Map();
      comboResult.combos.forEach((c) => nextCurr.set(c.comboSignature, c.comboRank));
      rankHistoryRef.current = {
        key: rankSnapshotKey,
        prev: rankHistoryRef.current.curr,
        curr: nextCurr,
      };
    }
    return rankHistoryRef.current.prev;
  }, [rankSnapshotKey, comboResult.combos]);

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

  // Preserve user-checked combos across weight/sort changes if they remain feasible; default to Top 3
  useEffect(() => {
    const availableSet = new Set(sortedCombos.map((c) => c.comboId));
    setCheckedComboIds((prev) => {
      const kept = prev.filter((id) => availableSet.has(id));
      if (kept.length > 0) return kept;
      return sortedCombos.slice(0, 3).map((c) => c.comboId);
    });
  }, [sortedCombos]);

  const toggleCheckedCombo = (comboId) => {
    setCheckedComboIds((prev) => {
      if (prev.includes(comboId)) {
        return prev.filter((id) => id !== comboId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), comboId];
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

  // Preserve user-checked dishes across filter/weight changes if they remain valid; default to Top 3
  useEffect(() => {
    const validSet = new Set(matrixResult.valid.map((d) => d.id));
    setCheckedDishIds((prev) => {
      const kept = prev.filter((id) => validSet.has(id));
      if (kept.length > 0) return kept;
      return matrixResult.valid.slice(0, 3).map((d) => d.id);
    });
  }, [matrixResult.valid]);

  const toggleCheckedDish = (dishId) => {
    setCheckedDishIds((prev) => {
      if (prev.includes(dishId)) {
        return prev.filter((id) => id !== dishId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), dishId];
      }
      return [...prev, dishId];
    });
  };

  const checkedDishes = useMemo(
    () =>
      checkedDishIds
        .map((id) => matrixResult.valid.find((d) => d.id === id))
        .filter(Boolean),
    [checkedDishIds, matrixResult.valid]
  );

  const activeDetailCombo = useMemo(
    () => comboResult.combos.find((c) => c.comboId === detailComboId) || null,
    [comboResult.combos, detailComboId]
  );

  const highlightedDishIds = useMemo(() => {
    const primary = checkedCombos[0];
    return new Set((primary?.items || []).map((d) => d.id));
  }, [checkedCombos]);

  const activeFilterCount =
    config.allergies.length +
    (config.dietaryPreference !== 'Normal' ? 1 : 0) +
    (config.dislikedIng.trim() ? 1 : 0);

  const visibleCombos = showAllCombos ? sortedCombos : sortedCombos.slice(0, 15);
  const filteredDishes = useMemo(() => {
    if (dishCategoryFilter === 'all') return matrixResult.valid;
    return matrixResult.valid.filter((d) => d.category === dishCategoryFilter);
  }, [matrixResult.valid, dishCategoryFilter]);
  const visibleDishes = showAllDishes ? filteredDishes : filteredDishes.slice(0, 10);
  const { excludeReasonSummary } = matrixResult;

  return (
    <div className="min-h-screen bg-[#f4f8f5] text-[#13241c]">
      {/* Header */}
      <header className="border-b border-[#dce7df] bg-white sticky top-0 z-30">
        <div className="max-w-[1540px] mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h1 className="flex items-baseline gap-0 text-2xl sm:text-[26px] font-bold tracking-[-0.03em] leading-none">
              <span className="text-[#13241c]">Menu</span>
              <span className="font-mono font-semibold text-[#1e6f50]">-DSS</span>
              <span className="ml-1 w-1.5 h-1.5 rounded-full bg-[#d97724] self-center" aria-hidden="true" />
            </h1>
            <p className="text-xs font-medium text-[#5c7266] tracking-[0.01em]">
              Hệ hỗ trợ ra quyết định thực đơn nhà hàng
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMenuModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1e6f50] hover:bg-[#16593f] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Thực đơn ({dssData.menu.length} món)
            </button>
          </div>
        </div>

        {/* Quick Scenario Strip */}
        <div className="border-t border-[#edf4ef] bg-[#f8fbf9]">
          <div className="max-w-[1540px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[#6b8075] mr-1">Kịch bản nhanh:</span>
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
                      : 'bg-white text-[#2c4237] border-[#dce7df] hover:border-[#1e6f50]'
                  }`}
                >
                  {qs.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-[1540px] mx-auto px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT SIDEBAR: STEP 1 (CONTEXT & CONSTRAINTS) + STEP 2 (WEIGHTS) */}
          <aside className="xl:col-span-4 space-y-4">
            {/* Card 1: Constraints & Context */}
            <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
              <div className="px-4 py-3 border-b border-[#dce7df] bg-[#f8fbf9] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wide text-[#13241c]">
                    Ngữ cảnh & Ràng buộc cứng (HỘI)
                  </h2>
                  <p className="text-[11px] text-[#6b8075]">
                    Lọc món không đạt trước khi tính điểm TOPSIS
                  </p>
                </div>
                {activeFilterCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-[#fdf1e6] border border-[#f5d3b3] text-[10px] font-mono font-semibold text-[#d97724]">
                    {activeFilterCount} bộ lọc
                  </span>
                )}
              </div>

              <div className="p-4 space-y-3.5">
                {/* Party size & Budget */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-[#f8fbf9] border border-[#dce7df] rounded-lg px-3 py-2 flex items-center justify-between">
                    <span className="text-xs text-[#475c51] flex items-center gap-1.5 font-medium">
                      <Users className="w-3.5 h-3.5 text-[#1e6f50]" />
                      Số người
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((p) => ({
                            ...p,
                            sessionId: 'CUSTOM',
                            partySize: Math.max(1, p.partySize - 1),
                          }))
                        }
                        className="w-6 h-6 rounded bg-white border border-[#cfe0d4] hover:bg-[#edf4ef] flex items-center justify-center cursor-pointer"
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
                        className="w-6 h-6 rounded bg-white border border-[#cfe0d4] hover:bg-[#edf4ef] flex items-center justify-center cursor-pointer"
                        aria-label="Tăng số người"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#f8fbf9] border border-[#dce7df] rounded-lg px-3 py-2">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-[#475c51] flex items-center gap-1 font-medium">
                        <Wallet className="w-3.5 h-3.5 text-[#d97724]" />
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
                </div>

                {/* Meal type, Dietary, Max Wait */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-[#5c7266] mb-1">Loại bữa</label>
                    <select
                      value={config.mealType}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          mealType: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#cfe0d4] bg-[#f8fbf9] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1e6f50]"
                    >
                      {MEAL_TYPE_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#5c7266] mb-1">Chế độ ăn</label>
                    <select
                      value={config.dietaryPreference}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          dietaryPreference: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-[#cfe0d4] bg-[#f8fbf9] px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#1e6f50]"
                    >
                      {DIETARY_OPTIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="bg-[#f8fbf9] border border-[#dce7df] rounded-lg px-3 py-2">
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-[#475c51] flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#1d6a8a]" />
                      Thời gian chờ tối đa
                    </span>
                    <span className="font-mono font-semibold text-[#13241c]">
                      {config.maxWaitTime} phút · x₀ = {matrixResult.targetKcal} kcal
                    </span>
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

                {/* Collapsible Allergies & Preferences */}
                <div className="pt-2 border-t border-[#edf4ef]">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-[#13241c] cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#d97724]" />
                      Dị ứng, Ẩm thực & Nguyên liệu kiêng
                    </span>
                    <span className="text-[11px] font-normal text-[#1e6f50]">
                      {showAdvancedFilters ? 'Thu gọn' : 'Mở rộng'}
                    </span>
                  </button>

                  {showAdvancedFilters && (
                    <div className="mt-3 space-y-3">
                      <div>
                        <span className="block text-[11px] text-[#5c7266] mb-1">
                          Dị ứng (Loại cứng HỘI):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {ALLERGEN_OPTIONS.map((al) => {
                            const active = config.allergies.includes(al);
                            return (
                              <button
                                key={al}
                                type="button"
                                onClick={() => toggleAllergy(al)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#d97724] text-white border-[#d97724]'
                                    : 'bg-[#f8fbf9] text-[#475c51] border-[#d5e3d9] hover:border-[#d97724]'
                                }`}
                              >
                                {al}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[#5c7266] mb-1">
                          Ẩm thực yêu thích (Cộng điểm G4):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {CUISINE_OPTIONS.map((cu) => {
                            const active = config.favoriteCuisines.includes(cu);
                            return (
                              <button
                                key={cu}
                                type="button"
                                onClick={() => toggleCuisine(cu)}
                                className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-[#1e6f50] text-white border-[#1e6f50]'
                                    : 'bg-[#f8fbf9] text-[#475c51] border-[#d5e3d9] hover:border-[#1e6f50]'
                                }`}
                              >
                                {cu}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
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
                          className="w-full rounded-md border border-[#cfe0d4] bg-[#f8fbf9] px-2.5 py-1.5 text-xs placeholder-[#7d9387] focus:outline-none focus:border-[#1e6f50]"
                        />
                        <label className="flex items-center gap-2 text-[11px] text-[#475c51] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={config.strictDisliked}
                            onChange={(e) =>
                              setConfig((p) => ({
                                ...p,
                                sessionId: 'CUSTOM',
                                strictDisliked: e.target.checked,
                              }))
                            }
                            style={{ accentColor: '#d97724' }}
                          />
                          <span>Loại cứng món chứa nguyên liệu không thích (thay vì chỉ trừ điểm G4)</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Card 2: Weight Selector */}
            <WeightSelector
              normWeights={matrixResult.normWeights}
              onChangeWeights={handleChangeWeights}
              presets={QUICK_PRIORITIES}
              activePresetId={config.priorityPreset}
            />
          </aside>

          {/* RIGHT WORKSPACE: FUNNEL SUMMARY + PRIMARY TABS */}
          <div className="xl:col-span-8 space-y-4">
            {/* 3-Step DSS Pipeline Funnel Summary */}
            <section className="bg-white border border-[#dce7df] rounded-xl p-3.5 shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f4f8f5] border border-[#dce7df] font-medium text-[#13241c]">
                    <Utensils className="w-3.5 h-3.5 text-[#1e6f50]" />
                    Thực đơn: <strong>{dssData.menu.length}</strong> món
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8ba194]" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#eaf5ef] border border-[#cde4d6] font-medium text-[#14533a]">
                    <Filter className="w-3.5 h-3.5" />
                    Đạt HỘI: <strong>{matrixResult.valid.length}</strong> món
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#8ba194]" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#edf4ef] border border-[#cfe0d4] font-medium text-[#1e6f50]">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tổ hợp khả thi: <strong>{comboResult.totalFeasible}</strong> combo
                  </span>
                </div>

                {/* Primary View Switcher */}
                <div className="flex items-center gap-1 bg-[#edf4ef] p-1 rounded-lg border border-[#d6e5db] self-start md:self-auto">
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('inspector')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      workspaceTab === 'inspector'
                        ? 'bg-[#1e6f50] text-white'
                        : 'text-[#475c51] hover:text-[#13241c]'
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    Bảng Quyết định
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('recommend')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      workspaceTab === 'recommend'
                        ? 'bg-[#1e6f50] text-white'
                        : 'text-[#475c51] hover:text-[#13241c]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Xếp hạng
                  </button>
                </div>
              </div>

              {/* Exclusion Reason Chips */}
              {matrixResult.excluded.length > 0 && (
                <div className="mt-2.5 pt-2.5 border-t border-[#edf4ef] flex flex-wrap items-center gap-1.5 text-[11px] text-[#5c7266]">
                  <span>Đã loại {matrixResult.excluded.length} món tại tầng HỘI:</span>
                  {excludeReasonSummary.unavailable > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#fdebe2] text-[#c2410c]">
                      Hết hàng: {excludeReasonSummary.unavailable}
                    </span>
                  )}
                  {excludeReasonSummary.waitTime > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#fdebe2] text-[#c2410c]">
                      Chờ &gt; {config.maxWaitTime}p: {excludeReasonSummary.waitTime}
                    </span>
                  )}
                  {excludeReasonSummary.allergy > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#fdebe2] text-[#c2410c]">
                      Dị ứng: {excludeReasonSummary.allergy}
                    </span>
                  )}
                  {excludeReasonSummary.dietary > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#fdebe2] text-[#c2410c]">
                      Chế độ ăn: {excludeReasonSummary.dietary}
                    </span>
                  )}
                  {excludeReasonSummary.disliked > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#fdebe2] text-[#c2410c]">
                      Nguyên liệu kiêng: {excludeReasonSummary.disliked}
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* WORKSPACE CONTENT */}
            {workspaceTab === 'recommend' ? (
              sortedCombos.length === 0 ? (
                <div className="bg-white border border-[#dce7df] rounded-xl p-10 text-center">
                  <AlertTriangle className="w-8 h-8 text-[#d97724] mx-auto mb-2" />
                  <h2 className="text-sm font-semibold text-[#13241c]">
                    Không sinh được tổ hợp thực đơn nào thỏa mãn toàn bộ ràng buộc
                  </h2>
                  <p className="text-xs text-[#5c7266] mt-1">
                    Hãy nới lỏng dị ứng, chế độ ăn hoặc tăng ngân sách / thời gian chờ tối đa ở cột bên trái.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfig(DEFAULT_CONFIG)}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1e6f50] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Đặt lại bộ lọc mặc định
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Ranked Combos & Dishes Section */}
                  <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                    <div className="px-4 py-3 border-b border-[#dce7df] bg-[#f8fbf9] flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-sm font-bold text-[#13241c]">
                            {rankingView === 'combo'
                              ? `Bảng Xếp Hạng Combo Đề Xuất (${comboResult.totalFeasible} tổ hợp)`
                              : `Bảng Xếp Hạng Món Lẻ (${filteredDishes.length} món đạt HỘI)`}
                          </h2>
                          <p className="text-[11px] text-[#6b8075]">
                            {rankingView === 'combo'
                              ? 'Tích tối đa 4 combo để đối chiếu trên Radar K1–K5 · Huy hiệu ▲/▼ cho biết biến động hạng'
                              : 'Xếp hạng TOPSIS Tầng 1 (Cᵢ*) · Tích tối đa 4 món để đối chiếu trên Radar G1–G7'}
                          </p>
                        </div>

                        <div className="inline-flex items-center bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px] shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setRankingView('dish');
                              setRadarMode('dish');
                            }}
                            className={`px-3 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                              rankingView === 'dish'
                                ? 'bg-white text-[#1e6f50] font-semibold shadow-xs'
                                : 'text-[#475c51] hover:text-[#13241c]'
                            }`}
                          >
                            Món lẻ ({matrixResult.valid.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRankingView('combo');
                              setRadarMode('combo');
                            }}
                            className={`px-3 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                              rankingView === 'combo'
                                ? 'bg-white text-[#1e6f50] font-semibold shadow-xs'
                                : 'text-[#475c51] hover:text-[#13241c]'
                            }`}
                          >
                            Combo ({comboResult.totalFeasible})
                          </button>
                        </div>
                      </div>

                      {rankingView === 'combo' ? (
                        <div className="flex flex-wrap items-center gap-1 bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px] w-fit">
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
                              className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                                comboSort === s.id
                                  ? 'bg-white text-[#1e6f50] font-semibold'
                                  : 'text-[#475c51] hover:text-[#13241c]'
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px] w-fit">
                          {[
                            { id: 'all', label: `Tất cả (${matrixResult.valid.length})` },
                            {
                              id: 'Main Course',
                              label: `Món chính (${matrixResult.valid.filter((d) => d.category === 'Main Course').length})`,
                            },
                            {
                              id: 'Appetizer',
                              label: `Khai vị (${matrixResult.valid.filter((d) => d.category === 'Appetizer').length})`,
                            },
                            {
                              id: 'Beverage',
                              label: `Đồ uống (${matrixResult.valid.filter((d) => d.category === 'Beverage').length})`,
                            },
                            {
                              id: 'Dessert',
                              label: `Tráng miệng (${matrixResult.valid.filter((d) => d.category === 'Dessert').length})`,
                            },
                          ].map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setDishCategoryFilter(cat.id)}
                              className={`px-2 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                                dishCategoryFilter === cat.id
                                  ? 'bg-white text-[#1e6f50] font-semibold'
                                  : 'text-[#475c51] hover:text-[#13241c]'
                              }`}
                            >
                              {cat.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {rankingView === 'combo' ? (
                      <>
                        <div className="divide-y divide-[#edf4ef] max-h-[500px] overflow-y-auto">
                          {visibleCombos.map((cb, idx) => {
                            const checkIdx = checkedComboIds.indexOf(cb.comboId);
                            const isChecked = checkIdx !== -1;
                            const slotColor = isChecked
                              ? PALETTE_SLOTS[checkIdx % PALETTE_SLOTS.length].stroke
                              : null;

                            const prevRank = prevRankMap.get(cb.comboSignature);
                            const rankDelta =
                              prevRank !== undefined ? prevRank - cb.comboRank : null;

                            return (
                              <div
                                key={cb.comboId}
                                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors tabular-nums ${
                                  isChecked ? 'bg-[#f4f9f6]' : 'hover:bg-[#f8fbf9]'
                                }`}
                              >
                                <div className="flex items-start gap-3 min-w-0 flex-1">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      toggleCheckedCombo(cb.comboId);
                                      setRadarMode('combo');
                                    }}
                                    className="w-4 h-4 mt-0.5 cursor-pointer shrink-0"
                                    style={{ accentColor: slotColor || '#1e6f50' }}
                                    aria-label={`Chọn Combo #${cb.comboRank} để đối chiếu`}
                                  />

                                  <div className="flex flex-col items-center shrink-0 w-10">
                                    <span
                                      className="font-mono text-xs font-bold"
                                      style={{ color: slotColor || '#13241c' }}
                                    >
                                      #{idx + 1}
                                    </span>
                                    {rankDelta !== null && rankDelta !== 0 && (
                                      <span
                                        className={`inline-flex items-center text-[10px] font-mono font-semibold ${
                                          rankDelta > 0 ? 'text-[#1e6f50]' : 'text-[#c2410c]'
                                        }`}
                                        title="Thay đổi thứ hạng TOPSIS so với lần tính trước"
                                      >
                                        {rankDelta > 0 ? (
                                          <>
                                            <ArrowUpRight className="w-2.5 h-2.5" />+{rankDelta}
                                          </>
                                        ) : (
                                          <>
                                            <ArrowDownRight className="w-2.5 h-2.5" />
                                            {rankDelta}
                                          </>
                                        )}
                                      </span>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setDetailComboId(cb.comboId)}
                                    className="min-w-0 flex-1 text-left cursor-pointer group"
                                  >
                                    {/* Category-tagged dish pills */}
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {cb.items.map((dish) => (
                                        <span
                                          key={dish.id}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#dce7df] group-hover:border-[#9dc4ae] text-[11px]"
                                        >
                                          <span className="text-[9px] font-semibold uppercase text-[#6b8075]">
                                            {CATEGORY_SHORT[dish.category] || dish.category}
                                          </span>
                                          <span className="font-semibold text-[#13241c]">
                                            {dish.dish_name}
                                          </span>
                                        </span>
                                      ))}
                                      {cb.tags.map((tag) => (
                                        <span
                                          key={tag}
                                          className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#eaf5ef] text-[#1e6f50] border border-[#cde4d6]"
                                        >
                                          {tag}
                                        </span>
                                      ))}
                                    </div>

                                    <div className="text-[11px] text-[#6b8075] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5">
                                      <span>{cb.kcalPerPerson} kcal/ng</span>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-0.5">
                                        <Star className="w-3 h-3 text-[#d97724] fill-[#d97724]" />
                                        {cb.avgRating}
                                      </span>
                                      <span>·</span>
                                      <span>Chờ tối đa {cb.maxPrepTime}p</span>
                                      <span>·</span>
                                      <span>{cb.totalServings} khẩu phần</span>
                                    </div>
                                  </button>
                                </div>

                                {/* Right Metrics */}
                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-7 sm:pl-0">
                                  <div className="text-right">
                                    <div className="font-mono text-xs font-bold text-[#13241c]">
                                      ${cb.totalCost.toFixed(2)}
                                    </div>
                                    <div className="text-[10px] font-mono text-[#6b8075]">
                                      {cb.budgetUsedPct}% ngân sách
                                    </div>
                                  </div>

                                  <div className="text-right min-w-[54px]">
                                    <div className="text-[10px] font-mono text-[#6b8075]">Cₖ*</div>
                                    <div className="font-mono text-xs font-bold text-[#1e6f50]">
                                      {cb.comboTopsisC.toFixed(3)}
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setDetailComboId(cb.comboId)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dce7df] bg-white hover:bg-[#edf4ef] text-[11px] font-medium text-[#13241c] cursor-pointer"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-[#1e6f50]" />
                                    Chi tiết
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {sortedCombos.length > 15 && (
                          <div className="px-4 py-2 border-t border-[#edf4ef] bg-[#f8fbf9] text-center">
                            <button
                              type="button"
                              onClick={() => setShowAllCombos((v) => !v)}
                              className="text-xs font-semibold text-[#1e6f50] hover:underline cursor-pointer"
                            >
                              {showAllCombos
                                ? 'Thu gọn về Top 15 combo'
                                : `Xem thêm ${sortedCombos.length - 15} combo khả thi khác`}
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        {filteredDishes.length === 0 ? (
                          <div className="p-6 text-center text-xs text-[#6b8075]">
                            Không có món nào thuộc nhóm này thỏa mãn điều kiện lọc HỘI.
                          </div>
                        ) : (
                          <div className="divide-y divide-[#edf4ef] max-h-[500px] overflow-y-auto">
                            {visibleDishes.map((dish) => {
                              const inSelectedCombo = highlightedDishIds.has(dish.id);
                              const dishRadarIdx = checkedDishIds.indexOf(dish.id);
                              const isDishChecked = dishRadarIdx !== -1;
                              const dishSlotColor = isDishChecked
                                ? PALETTE_SLOTS[dishRadarIdx % PALETTE_SLOTS.length].stroke
                                : null;

                              return (
                                <div
                                  key={dish.id}
                                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors tabular-nums ${
                                    isDishChecked
                                      ? 'bg-[#f4f9f6]'
                                      : 'hover:bg-[#f8fbf9]'
                                  }`}
                                >
                                  <div className="flex items-start gap-3 min-w-0 flex-1">
                                    <input
                                      type="checkbox"
                                      checked={isDishChecked}
                                      onChange={() => {
                                        toggleCheckedDish(dish.id);
                                        setRadarMode('dish');
                                      }}
                                      aria-label={`Chọn ${dish.dish_name} để so sánh Radar`}
                                      className="w-4 h-4 mt-0.5 cursor-pointer shrink-0"
                                      style={{ accentColor: dishSlotColor || '#1e6f50' }}
                                    />

                                    <div className="flex flex-col items-center shrink-0 w-10">
                                      <span
                                        className="font-mono text-xs font-bold"
                                        style={{ color: dishSlotColor || '#13241c' }}
                                      >
                                        #{dish.topsisRank}
                                      </span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-xs font-bold text-[#13241c]">
                                          {dish.dish_name}
                                        </span>
                                        <span className="px-1.5 py-0 rounded bg-white border border-[#dce7df] text-[10px] font-medium text-[#475c51]">
                                          {CATEGORY_SHORT[dish.category] || dish.category}
                                        </span>
                                        <span className="text-[11px] text-[#6b8075]">
                                          {dish.cuisine_type} · {dish.food_type}
                                        </span>
                                        {inSelectedCombo && (
                                          <span className="px-1.5 py-0 rounded bg-[#eaf5ef] text-[#1e6f50] text-[10px] font-semibold border border-[#cde4d6]">
                                            Trong Combo #1
                                          </span>
                                        )}
                                      </div>

                                      <div className="text-[11px] font-mono text-[#6b8075] flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                                        <span className="inline-flex items-center gap-0.5">
                                          <Flame className="w-3 h-3 text-[#d97724]" />
                                          {dish.calories} kcal
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Users className="w-3 h-3 text-[#1e6f50]" />
                                          {dish.serving_size} ng
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Clock className="w-3 h-3 text-[#1d6a8a]" />
                                          {dish.prep_time_min}p
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Star className="w-3 h-3 text-[#d97724] fill-[#d97724]" />
                                          {dish.customer_rating}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <TrendingUp className="w-3 h-3 text-[#7c3a6b]" />
                                          {dish.units_sold}
                                        </span>
                                      </div>

                                      {dish.hasDislikedIng && (
                                        <p className="text-[10px] text-[#c2410c] mt-0.5">
                                          Lưu ý: chứa nguyên liệu không thích ({dish.matchedDisliked.join(', ')})
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-7 sm:pl-0">
                                    <div className="text-right">
                                      <div className="font-mono text-xs font-bold text-[#13241c]">
                                        ${dish.selling_price.toFixed(2)}
                                      </div>
                                    </div>
                                    <div className="text-right min-w-[54px]">
                                      <div className="text-[10px] font-mono text-[#6b8075]">Cᵢ*</div>
                                      <div className="font-mono text-xs font-bold text-[#1e6f50]">
                                        {dish.topsisC.toFixed(3)}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {filteredDishes.length > 10 && (
                          <div className="px-4 py-2 border-t border-[#edf4ef] bg-[#f8fbf9] text-center">
                            <button
                              type="button"
                              onClick={() => setShowAllDishes((v) => !v)}
                              className="text-xs font-semibold text-[#1e6f50] hover:underline cursor-pointer"
                            >
                              {showAllDishes
                                ? 'Thu gọn về Top 10 món'
                                : `Xem thêm ${filteredDishes.length - 10} món đạt HỘI khác`}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </section>

                  {/* Dual-Mode Radar Comparison (Combo K1–K5 | Dish G1–G7) */}
                  <section className="bg-white border border-[#dce7df] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                    <div className="px-4 py-2.5 border-b border-[#dce7df] bg-[#f8fbf9] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-[#1e6f50]" />
                        <h2 className="text-xs font-bold uppercase tracking-wide text-[#13241c]">
                          {radarMode === 'combo'
                            ? `Biểu đồ Radar Combo K1–K5 (${checkedCombos.length}/4 đã chọn)`
                            : `Biểu đồ Radar Món lẻ G1–G7 (${checkedDishes.length}/4 đã chọn)`}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center bg-[#edf4ef] p-0.5 rounded-lg border border-[#d6e5db] text-[11px]">
                          <button
                            type="button"
                            onClick={() => setRadarMode('dish')}
                            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                              radarMode === 'dish'
                                ? 'bg-white text-[#1e6f50] font-semibold shadow-xs'
                                : 'text-[#475c51] hover:text-[#13241c]'
                            }`}
                          >
                            Món lẻ (G1–G7)
                          </button>
                          <button
                            type="button"
                            onClick={() => setRadarMode('combo')}
                            className={`px-2.5 py-1 rounded-md font-medium cursor-pointer transition-colors ${
                              radarMode === 'combo'
                                ? 'bg-white text-[#1e6f50] font-semibold shadow-xs'
                                : 'text-[#475c51] hover:text-[#13241c]'
                            }`}
                          >
                            Combo (K1–K5)
                          </button>
                        </div>

                        {matrixResult.spearmanRho !== null && (
                          <span className="text-[11px] font-mono text-[#5c7266] hidden sm:inline">
                            ρ(TOPSIS, WSM) = {matrixResult.spearmanRho.toFixed(3)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="p-4">
                      <RadarChart
                        mode={radarMode}
                        combos={checkedCombos}
                        dishes={checkedDishes}
                      />
                    </div>
                  </section>
                </div>
              )
            ) : (
              /* TAB 2: DSS INSPECTOR (FULL 2-STAGE MATRICES & FORMULAS) */
              <div className="space-y-4">
                <DecisionTable
                  matrixResult={matrixResult}
                  comboResult={comboResult}
                  highlightedDishIds={highlightedDishIds}
                  checkedComboIds={checkedComboIds}
                  stageTab={inspectorStage}
                  onStageChange={setInspectorStage}
                />

                <section className="bg-white border border-[#dce7df] rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Calculator className="w-4 h-4 text-[#1e6f50]" />
                      <h2 className="text-xs font-bold uppercase tracking-wide text-[#13241c]">
                        {inspectorStage === 'dish'
                          ? 'Công thức chuẩn hóa Tầng 1 (G1–G7)'
                          : 'Công thức chuẩn hóa Tầng 2 (K1–K5)'}
                      </h2>
                    </div>
                    {matrixResult.spearmanRho !== null && (
                      <span className="text-[11px] font-mono text-[#5c7266]">
                        Tương quan Tầng 1 ρ(TOPSIS, WSM) = {matrixResult.spearmanRho.toFixed(3)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#475c51] leading-relaxed">
                    {inspectorStage === 'dish' ? (
                      <>
                        <strong>Tầng 1 (Món lẻ {dssData.menu.length}×7):</strong> Lọc cứng HỘI → chuẩn hóa{' '}
                        <span className="font-mono text-[#13241c]">rᵢⱼ ∈ [0, 1]</span> → nhân trọng số{' '}
                        <span className="font-mono text-[#13241c]">vᵢⱼ = rᵢⱼ · wⱼ</span> → TOPSIS{' '}
                        <span className="font-mono text-[#13241c]">Cᵢ*</span> để chọn Top-K món theo từng danh mục.
                      </>
                    ) : (
                      <>
                        <strong>Tầng 2 (Tổ hợp Combo):</strong> Sinh tổ hợp thỏa ngân sách & khẩu phần → chuẩn hóa 5 tiêu chí{' '}
                        <span className="font-mono text-[#13241c]">K1–K5</span> → TOPSIS{' '}
                        <span className="font-mono text-[#13241c]">Cₖ*</span> để xếp hạng toàn bộ combo khả thi.
                      </>
                    )}
                  </p>

                  <div className="overflow-x-auto rounded-lg border border-[#dce7df]">
                    <table className="w-full text-[11px] border-collapse tabular-nums">
                      <thead>
                        <tr className="bg-[#f4f8f5] border-b border-[#dce7df] text-[#5c7266]">
                          <th className="py-1.5 px-2.5 text-left">
                            {inspectorStage === 'dish' ? 'Tiêu chí Tầng 1' : 'Tiêu chí Tầng 2'}
                          </th>
                          <th className="py-1.5 px-2.5 text-left">
                            {inspectorStage === 'dish'
                              ? 'Công thức cấp Món lẻ [0–1]'
                              : 'Công thức cấp Combo [0–1]'}
                          </th>
                          <th className="py-1.5 px-2.5 text-right">
                            {inspectorStage === 'dish' ? 'Trọng số wⱼ' : 'Trọng số wₖ'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf4ef]">
                        {(inspectorStage === 'dish' ? CRITERIA_META : COMBO_CRITERIA_META).map((c) => {
                          const weightVal =
                            inspectorStage === 'dish'
                              ? (matrixResult.normWeights[c.key] || 0) * 100
                              : (comboResult.comboWeights[c.key] || 0) * 100;
                          return (
                            <tr key={c.id}>
                              <td className="py-1.5 px-2.5 font-semibold text-[#13241c] whitespace-nowrap">
                                {c.id} · {c.name}
                              </td>
                              <td className="py-1.5 px-2.5 font-mono text-[10px] text-[#475c51]">
                                {c.formula}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-[#1e6f50]">
                                {weightVal.toFixed(0)}%
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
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
