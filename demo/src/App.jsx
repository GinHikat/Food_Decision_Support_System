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
  Sparkles,
  SlidersHorizontal,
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
import Segmented from './components/Segmented';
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
import { labelOf } from './utils/labels';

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

const STEPS = [
  { label: 'Bữa ăn', title: 'Hôm nay bạn đi ăn thế nào?', hint: 'Số người, ngân sách và thời gian của bữa này.' },
  { label: 'Ràng buộc', title: 'Có gì cần tránh?', hint: 'Dị ứng bị loại cứng; ẩm thực yêu thích được cộng điểm.' },
  { label: 'Ưu tiên', title: 'Điều gì quan trọng nhất?', hint: 'Chọn một chế độ hoặc tự chỉnh trọng số, tổng luôn bằng 100%.' },
  { label: 'Kết quả' },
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
  customComboWeights: null,
};

function mapPriorityToPreset(priority) {
  if (priority === 'Cost-Saving') return QUICK_PRIORITIES[1];
  if (priority === 'Healthy & Diet') return QUICK_PRIORITIES[4];
  return QUICK_PRIORITIES[3];
}

export default function App() {
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [workspaceTab, setWorkspaceTab] = useState('inspector'); // 'recommend' | 'inspector'
  const [step, setStep] = useState(0); // index into STEPS
  const [showPrefs, setShowPrefs] = useState(false); // settings panel beside the results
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

  const sidePrefs = step === 3 && showPrefs;
  const stepSummary = [
    `${config.partySize} người · $${config.budgetLimit}`,
    `${config.allergies.length} dị ứng · ${config.favoriteCuisines.length} ẩm thực`,
    QUICK_PRIORITIES.find((p) => p.id === config.priorityPreset)?.label ?? 'Tự chỉnh',
    `${comboResult.totalFeasible} combo`,
  ];
  const visibleCombos = showAllCombos ? sortedCombos : sortedCombos.slice(0, 15);
  const filteredDishes = useMemo(() => {
    if (dishCategoryFilter === 'all') return matrixResult.valid;
    return matrixResult.valid.filter((d) => d.category === dishCategoryFilter);
  }, [matrixResult.valid, dishCategoryFilter]);
  const visibleDishes = showAllDishes ? filteredDishes : filteredDishes.slice(0, 10);
  const { excludeReasonSummary } = matrixResult;

  return (
    <div className="min-h-screen lg:h-screen lg:flex lg:flex-col text-ink">
      {/* Header */}
      <header className="shrink-0 bg-white border-b border-line px-4 lg:px-5 py-2.5 flex flex-wrap items-center gap-x-5 gap-y-2">
        <h1 className="text-xl font-bold tracking-[-0.02em] whitespace-nowrap" title="Hệ hỗ trợ ra quyết định thực đơn nhà hàng">
          Menu-DSS
        </h1>

        <nav aria-label="Các bước" className="order-last w-full lg:order-none lg:w-auto lg:flex-1">
          <ol className="flex lg:justify-center gap-1 overflow-x-auto">
            {STEPS.map((st, i) => (
              <li key={st.label} className="shrink-0">
                <button
                  type="button"
                  aria-current={step === i ? 'step' : undefined}
                  onClick={() => setStep(i)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-left cursor-pointer transition-colors ${
                    step === i ? 'bg-brand text-white' : 'text-ink hover:bg-mist'
                  }`}
                >
                  <span className="text-lg font-bold leading-none">{i + 1}</span>
                  <span className="leading-tight">
                    <span className="block text-xs font-semibold">{st.label}</span>
                    <span className={`block text-[11px] ${step === i ? 'text-white/85' : 'text-ink-3'}`}>
                      {stepSummary[i]}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMenuModal(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap min-h-9 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              Thực đơn<span className="hidden sm:inline"> ({dssData.menu.length} món)</span>
            </span>
          </button>
        </div>
      </header>

      <main
        className={`lg:flex-1 lg:min-h-0 p-4 lg:p-5 ${
          step === 3 ? 'flex flex-col md:flex-row gap-4' : 'lg:overflow-y-auto'
        }`}
      >
        <div
          id="bang-lua-chon"
          role={sidePrefs ? 'region' : undefined}
          aria-label={sidePrefs ? 'Đổi lựa chọn' : undefined}
          tabIndex={sidePrefs ? 0 : undefined}
          hidden={step === 3 && !showPrefs}
          className={
            sidePrefs
              ? 'prefs-side shrink-0 md:w-[240px] md:self-start lg:self-auto lg:w-[280px] xl:w-[340px] lg:overflow-y-auto bg-white border border-line rounded-xl'
              : 'wizard w-full max-w-3xl mx-auto self-start bg-white border border-line rounded-2xl shadow-xl'
          }
        >
            <div className="px-6 pt-5 pb-4 border-b border-line" hidden={sidePrefs}>
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink">{STEPS[step].title}</h2>
              <p className="mt-1 text-sm text-ink-3">{STEPS[step].hint}</p>
            </div>

            <div className={sidePrefs ? 'p-4 border-b border-line' : 'p-6'} hidden={!sidePrefs && step !== 0}>
              <div role="group" aria-label="Kịch bản nhanh" className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-sm text-ink-3 mr-1">Chọn nhanh:</span>
                {QUICK_SCENARIOS.map((qs) => {
                  const isActive = config.sessionId === qs.id;
                  return (
                    <button
                      key={qs.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleLoadSession(qs.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        isActive ? 'bg-brand text-white' : 'bg-mist text-ink hover:bg-brand-line'
                      }`}
                    >
                      {qs.label}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-5">
                {/* Party size & Budget */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-xs text-ink-2 flex items-center gap-1.5 font-medium">
                      <Users className="w-3.5 h-3.5 text-brand" />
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
                        className="w-7 pointer-coarse:w-11 rounded bg-white border border-line-strong hover:bg-mist flex items-center justify-center cursor-pointer"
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
                        className="w-7 pointer-coarse:w-11 rounded bg-white border border-line-strong hover:bg-mist flex items-center justify-center cursor-pointer"
                        aria-label="Tăng số người"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="py-1">
                    <div className="flex items-center justify-between gap-1 whitespace-nowrap text-xs mb-1">
                      <span className="text-ink-2 flex items-center gap-1 font-medium">
                        <Wallet className="w-3.5 h-3.5 text-amber" />
                        Ngân sách
                      </span>
                      <span className="font-mono font-bold text-ink tabular-nums">
                        ${config.budgetLimit}{' '}
                        <span className="text-[11px] font-normal text-ink-3">
                          (${matrixResult.budgetPerPerson}/ng)
                        </span>
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Ngân sách"
                      aria-valuetext={`$${config.budgetLimit}`}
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
                    <label htmlFor="meal-type" className="block text-xs text-ink-3 mb-1">Loại bữa</label>
                    <select
                      id="meal-type"
                      value={config.mealType}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          mealType: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-line-strong bg-panel px-2.5 py-1.5 text-xs"
                    >
                      {MEAL_TYPE_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="diet" className="block text-xs text-ink-3 mb-1">Chế độ ăn</label>
                    <select
                      id="diet"
                      value={config.dietaryPreference}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          sessionId: 'CUSTOM',
                          dietaryPreference: e.target.value,
                        }))
                      }
                      className="w-full rounded-md border border-line-strong bg-panel px-2.5 py-1.5 text-xs"
                    >
                      {DIETARY_OPTIONS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="col-span-2 text-xs text-ink-3">
                    Mục tiêu năng lượng x₀ ={' '}
                    <span className="font-mono text-ink">{matrixResult.targetKcal} kcal</span>/người
                  </p>
                </div>

                <div className="py-1">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-ink-2 flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-sea" />
                      Thời gian chờ tối đa
                    </span>
                    <span className="font-mono font-semibold text-ink">
                      {config.maxWaitTime} phút
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Thời gian chờ tối đa"
                      aria-valuetext={`${config.maxWaitTime} phút`}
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
              </div>
            </div>

            <div className={sidePrefs ? 'p-4 border-b border-line' : 'p-6'} hidden={!sidePrefs && step !== 1}>
              <div className="space-y-5">
                      <div>
                        <span className="block text-xs text-ink-3 mb-1">
                          Dị ứng (Loại cứng HỘI):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {ALLERGEN_OPTIONS.map((al) => {
                            const active = config.allergies.includes(al);
                            return (
                              <button
                                key={al}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleAllergy(al)}
                                className={`px-2 py-0.5 rounded text-xs font-medium border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-amber-ink text-white border-amber-ink'
                                    : 'bg-panel text-ink-2 border-line-strong hover:border-amber'
                                }`}
                              >
                                {labelOf(al)}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs text-ink-3 mb-1">
                          Ẩm thực yêu thích (Cộng điểm G4):
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {CUISINE_OPTIONS.map((cu) => {
                            const active = config.favoriteCuisines.includes(cu);
                            return (
                              <button
                                key={cu}
                                type="button"
                                aria-pressed={active}
                                onClick={() => toggleCuisine(cu)}
                                className={`px-2 py-0.5 rounded text-xs font-medium border cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-brand text-white border-brand'
                                    : 'bg-panel text-ink-2 border-line-strong hover:border-brand'
                                }`}
                              >
                                {labelOf(cu)}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <input
                          type="text"
                          aria-label="Nguyên liệu không thích"
                          placeholder="Nguyên liệu không thích (vd: mushrooms, garlic)"
                          value={config.dislikedIng}
                          onChange={(e) =>
                            setConfig((p) => ({
                              ...p,
                              sessionId: 'CUSTOM',
                              dislikedIng: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border border-line-strong bg-panel px-2.5 py-1.5 text-xs placeholder-ink-3"
                        />
                        <label className="flex items-center gap-2 text-xs text-ink-2 cursor-pointer select-none">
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
                            style={{ accentColor: 'var(--color-amber-ink)' }}
                          />
                          <span>Loại cứng món chứa nguyên liệu không thích (thay vì chỉ trừ điểm G4)</span>
                        </label>
                      </div>
                    </div>
            </div>

            <div className="px-2 py-1" hidden={!sidePrefs && step !== 2}>
              <WeightSelector
              normWeights={matrixResult.normWeights}
              onChangeWeights={handleChangeWeights}
              presets={QUICK_PRIORITIES}
              activePresetId={config.priorityPreset}
            />
            </div>

            <div className="px-6 py-4 border-t border-line flex flex-wrap items-center gap-3" hidden={sidePrefs}>
              <p role="status" className="text-sm text-ink-2 mr-auto">
                <strong className="text-ink">{matrixResult.valid.length}</strong>/{dssData.menu.length} món đạt ·{' '}
                <strong className="text-ink">{comboResult.totalFeasible}</strong> combo
                {comboResult.combos[0] && (
                  <span className="block text-xs text-ink-3">
                    Đang dẫn đầu: {comboResult.combos[0].items.map((d) => d.dish_name).join(' + ')} · $
                    {comboResult.combos[0].totalCost.toFixed(2)}
                  </span>
                )}
              </p>
              {step > 0 && (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="px-4 py-2 rounded-lg border border-line-strong text-sm font-semibold text-ink hover:bg-mist cursor-pointer"
                >
                  Quay lại
                </button>
              )}
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="px-5 py-2 rounded-lg bg-brand hover:bg-brand-dark text-white text-sm font-semibold cursor-pointer"
              >
                {step === 2 ? 'Xem kết quả' : 'Tiếp tục'}
              </button>
            </div>
          </div>

          {/* RIGHT WORKSPACE: FUNNEL SUMMARY + PRIMARY TABS */}
          <div id="ket-qua" hidden={step !== 3} className="flex-1 lg:h-full min-w-0 flex flex-col gap-4 lg:overflow-y-auto [&>*]:shrink-0">
            {/* 3-Step DSS Pipeline Funnel Summary */}
            <section className="bg-white border border-line rounded-xl p-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-canvas border border-line font-medium text-ink">
                    <Utensils className="w-3.5 h-3.5 text-brand" />
                    Thực đơn: <strong>{dssData.menu.length}</strong> món
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-3" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-tint border border-brand-line font-medium text-brand-dark">
                    <Filter className="w-3.5 h-3.5" />
                    Đạt HỘI: <strong>{matrixResult.valid.length}</strong> món
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-ink-3" />
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-mist border border-line-strong font-medium text-brand" role="status">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tổ hợp khả thi: <strong>{comboResult.totalFeasible}</strong> combo
                  </span>
                </div>

                {/* Primary View Switcher */}
                <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-expanded={showPrefs}
                  aria-controls="bang-lua-chon"
                  onClick={() => setShowPrefs((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line-strong bg-white text-xs font-semibold text-ink hover:bg-mist cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  {showPrefs ? 'Ẩn lựa chọn' : 'Đổi lựa chọn'}
                </button>
                <Segmented
                  strong
                  label="Chế độ xem"
                  value={workspaceTab}
                  onChange={setWorkspaceTab}
                  options={[
                    { id: 'inspector', label: 'Bảng quyết định', icon: Table2 },
                    { id: 'recommend', label: 'Xếp hạng', icon: CheckCircle2 },
                  ]}
                />
                </div>
              </div>

              {/* Exclusion Reason Chips */}
              {matrixResult.excluded.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                  <span>Đã loại {matrixResult.excluded.length} món tại tầng HỘI:</span>
                  {excludeReasonSummary.unavailable > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-tint text-danger">
                      Hết hàng: {excludeReasonSummary.unavailable}
                    </span>
                  )}
                  {excludeReasonSummary.waitTime > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-tint text-danger">
                      Chờ &gt; {config.maxWaitTime}p: {excludeReasonSummary.waitTime}
                    </span>
                  )}
                  {excludeReasonSummary.allergy > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-tint text-danger">
                      Dị ứng: {excludeReasonSummary.allergy}
                    </span>
                  )}
                  {excludeReasonSummary.dietary > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-tint text-danger">
                      Chế độ ăn: {excludeReasonSummary.dietary}
                    </span>
                  )}
                  {excludeReasonSummary.disliked > 0 && (
                    <span className="px-2 py-0.5 rounded bg-danger-tint text-danger">
                      Nguyên liệu kiêng: {excludeReasonSummary.disliked}
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* WORKSPACE CONTENT */}
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(240px,32%)] lg:!shrink lg:flex-1 lg:min-h-[520px] lg:grid-rows-[minmax(0,1fr)]">
            <div className="min-w-0 min-h-0 lg:overflow-y-auto">
            {workspaceTab === 'recommend' ? (
              sortedCombos.length === 0 ? (
                <div className="bg-white border border-line rounded-xl p-10 text-center">
                  <AlertTriangle className="w-8 h-8 text-amber mx-auto mb-2" />
                  <h2 className="text-sm font-semibold text-ink">
                    Không sinh được tổ hợp thực đơn nào thỏa mãn toàn bộ ràng buộc
                  </h2>
                  <p className="text-xs text-ink-3 mt-1">
                    Bấm “Đổi lựa chọn” để bỏ bớt dị ứng, đổi chế độ ăn hoặc tắt lọc cứng nguyên liệu không thích.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfig(DEFAULT_CONFIG)}
                    className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Đặt lại bộ lọc mặc định
                  </button>
                </div>
              ) : (
                <div className="flex flex-col min-h-0 lg:h-full">
                  {/* Ranked Combos & Dishes Section */}
                  <section className="bg-white border border-line rounded-xl overflow-hidden flex flex-col min-h-0 lg:flex-1">
                    <div className="px-4 py-3 border-b border-line bg-panel flex flex-wrap items-center justify-between gap-2">
                      <div className="contents">
                        <div className="w-full">
                          <h2 className="text-sm font-bold text-ink">
                            {rankingView === 'combo'
                              ? 'Bảng xếp hạng combo'
                              : `Bảng xếp hạng món lẻ (${filteredDishes.length} món đạt HỘI)`}
                          </h2>
                          <p className="text-xs text-ink-3">
                            {rankingView === 'combo'
                              ? 'Chọn tối đa 4 để so sánh, chọn thêm sẽ thay cái sớm nhất. # là hạng TOPSIS.'
                              : 'Chọn tối đa 4 để so sánh, chọn thêm sẽ thay cái sớm nhất. # là hạng TOPSIS.'}
                          </p>
                        </div>

                        <Segmented
                          label="Loại xếp hạng"
                          value={rankingView}
                          onChange={(view) => {
                            setRankingView(view);
                            setRadarMode(view);
                          }}
                          options={[
                            { id: 'dish', label: `Món lẻ (${matrixResult.valid.length})` },
                            { id: 'combo', label: `Combo (${comboResult.totalFeasible})` },
                          ]}
                        />
                      </div>

                      {rankingView === 'combo' ? (
                        <Segmented
                          label="Sắp xếp combo"
                          value={comboSort}
                          onChange={setComboSort}
                          options={[
                            { id: 'topsis', label: 'TOPSIS' },
                            { id: 'cost', label: 'Rẻ nhất' },
                            { id: 'rating', label: 'Rating' },
                            { id: 'popular', label: 'Best-seller' },
                          ]}
                        />
                      ) : (
                        <Segmented
                          label="Nhóm món"
                          value={dishCategoryFilter}
                          onChange={setDishCategoryFilter}
                          options={[
                            { id: 'all', label: `Tất cả (${matrixResult.valid.length})` },
                            ...['Main Course', 'Appetizer', 'Beverage', 'Dessert'].map((id) => ({
                              id,
                              label: `${labelOf(id)} (${matrixResult.valid.filter((d) => d.category === id).length})`,
                            })),
                          ]}
                        />
                      )}
                    </div>

                    {rankingView === 'combo' ? (
                      <>
                        <div role="region" aria-label="Bảng xếp hạng combo" tabIndex={0} className="relative divide-y divide-mist max-h-[500px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto">
                          {visibleCombos.map((cb) => {
                            const checkIdx = checkedComboIds.indexOf(cb.comboId);
                            const isChecked = checkIdx !== -1;
                            const slotColor = isChecked
                              ? PALETTE_SLOTS[checkIdx % PALETTE_SLOTS.length].stroke
                              : null;
                            const slotInk = isChecked ? PALETTE_SLOTS[checkIdx % PALETTE_SLOTS.length].ink : null;

                            const prevRank = prevRankMap.get(cb.comboSignature);
                            const rankDelta =
                              prevRank !== undefined ? prevRank - cb.comboRank : null;

                            return (
                              <div
                                key={cb.comboId}
                                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors tabular-nums ${
                                  isChecked ? 'bg-selected' : 'hover:bg-panel'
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
                                    className="mt-0.5 cursor-pointer shrink-0"
                                    style={{ accentColor: slotColor || 'var(--color-brand)' }}
                                    aria-label={`Chọn Combo #${cb.comboRank} để đối chiếu`}
                                  />

                                  <div className="flex flex-col items-center shrink-0 w-10">
                                    <span
                                      className="font-mono text-xs font-bold"
                                      style={{ color: slotInk || 'var(--color-ink)' }}
                                    >
                                      #{cb.comboRank}
                                    </span>
                                    {rankDelta !== null && rankDelta !== 0 && (
                                      <span
                                        className={`inline-flex items-center text-[11px] font-mono font-semibold ${
                                          rankDelta > 0 ? 'text-brand' : 'text-danger'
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
                                    <div className="text-sm font-semibold text-ink leading-snug group-hover:text-brand">
                                      {cb.items.map((dish) => dish.dish_name).join(' + ')}
                                      {cb.tags.map((tag) => (
                                        <span
                                          key={tag}
                                          className="ml-1.5 inline-block align-middle px-1.5 rounded text-[11px] font-semibold bg-brand-tint text-brand"
                                        >
                                          {tag}
                                        </span>
                                      ))}
                                    </div>

                                    <div className="text-xs text-ink-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5">
                                      <span>{cb.kcalPerPerson} kcal/ng</span>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-0.5">
                                        <Star className="w-3 h-3 text-amber fill-amber" />
                                        {cb.avgRating}
                                      </span>
                                      <span>·</span>
                                      <span className={cb.maxPrepTime > config.maxWaitTime ? 'font-semibold text-danger' : ''}>
                                        Chờ tối đa {cb.maxPrepTime}p
                                        {cb.maxPrepTime > config.maxWaitTime && ` (quá ${config.maxWaitTime}p)`}
                                      </span>
                                      <span>·</span>
                                      <span className={cb.totalServings < config.partySize ? 'font-semibold text-danger' : ''}>
                                        {cb.totalServings} khẩu phần
                                        {cb.totalServings < config.partySize && ` (thiếu cho ${config.partySize} người)`}
                                      </span>
                                    </div>
                                  </button>
                                </div>

                                {/* Right Metrics */}
                                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-7 sm:pl-0">
                                  <div className="text-right">
                                    <div className="font-mono text-xs font-bold text-ink">
                                      ${cb.totalCost.toFixed(2)}
                                    </div>
                                    <div className="text-xs font-mono font-bold text-brand">
                                      Cₖ* {cb.comboTopsisC.toFixed(3)}
                                    </div>
                                    <div
                                      className={`text-[11px] font-mono ${
                                        cb.overBudget ? 'font-semibold text-danger' : 'text-ink-3'
                                      }`}
                                    >
                                      {cb.budgetUsedPct}% ngân sách
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setDetailComboId(cb.comboId)}
                                    title="Chi tiết"
                                    className="relative inline-flex items-center justify-center min-w-8 pointer-coarse:min-w-11 rounded-lg border border-line bg-white hover:bg-mist cursor-pointer"
                                  >
                                    <Eye className="w-4 h-4 text-brand" aria-hidden="true" />
                                    <span className="sr-only">Chi tiết</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {sortedCombos.length > 15 && (
                          <div className="px-4 py-2 border-t border-mist bg-panel text-center">
                            <button
                              type="button"
                              onClick={() => setShowAllCombos((v) => !v)}
                              className="text-xs font-semibold text-brand hover:underline cursor-pointer"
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
                          <div className="p-6 text-center text-xs text-ink-3">
                            Không có món nào thuộc nhóm này thỏa mãn điều kiện lọc HỘI.
                          </div>
                        ) : (
                          <div role="region" aria-label="Bảng xếp hạng món lẻ" tabIndex={0} className="relative divide-y divide-mist max-h-[500px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-y-auto">
                            {visibleDishes.map((dish) => {
                              const inSelectedCombo = highlightedDishIds.has(dish.id);
                              const dishRadarIdx = checkedDishIds.indexOf(dish.id);
                              const isDishChecked = dishRadarIdx !== -1;
                              const dishSlotColor = isDishChecked
                                ? PALETTE_SLOTS[dishRadarIdx % PALETTE_SLOTS.length].stroke
                                : null;
                              const dishSlotInk = isDishChecked
                                ? PALETTE_SLOTS[dishRadarIdx % PALETTE_SLOTS.length].ink
                                : null;

                              return (
                                <div
                                  key={dish.id}
                                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors tabular-nums ${
                                    isDishChecked
                                      ? 'bg-selected'
                                      : 'hover:bg-panel'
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
                                      className="mt-0.5 cursor-pointer shrink-0"
                                      style={{ accentColor: dishSlotColor || 'var(--color-brand)' }}
                                    />

                                    <div className="flex flex-col items-center shrink-0 w-10">
                                      <span
                                        className="font-mono text-xs font-bold"
                                        style={{ color: dishSlotInk || 'var(--color-ink)' }}
                                      >
                                        #{dish.topsisRank}
                                      </span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="text-xs font-bold text-ink">
                                          {dish.dish_name}
                                        </span>
                                        <span className="px-1.5 py-0 rounded bg-white border border-line text-[11px] font-medium text-ink-2">
                                          {labelOf(dish.category)}
                                        </span>
                                        <span className="text-xs text-ink-3">
                                          {labelOf(dish.cuisine_type)} · {labelOf(dish.food_type)}
                                        </span>
                                        {inSelectedCombo && (
                                          <span className="px-1.5 py-0 rounded bg-brand-tint text-brand text-[11px] font-semibold border border-brand-line">
                                            Trong Combo #{checkedCombos[0].comboRank}
                                          </span>
                                        )}
                                      </div>

                                      <div className="text-xs font-mono text-ink-3 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 mt-1">
                                        <span className="inline-flex items-center gap-0.5">
                                          <Flame className="w-3 h-3 text-amber" />
                                          {dish.calories} kcal
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Users className="w-3 h-3 text-brand" />
                                          {dish.serving_size} ng
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Clock className="w-3 h-3 text-sea" />
                                          <span className={dish.prep_time_min > config.maxWaitTime ? 'font-semibold text-danger' : ''}>
                                            {dish.prep_time_min}p
                                            {dish.prep_time_min > config.maxWaitTime && ` (quá ${config.maxWaitTime}p)`}
                                          </span>
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <Star className="w-3 h-3 text-amber fill-amber" />
                                          {dish.customer_rating}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5">
                                          <TrendingUp className="w-3 h-3 text-plum" />
                                          {dish.units_sold}
                                        </span>
                                      </div>

                                      {dish.hasDislikedIng && (
                                        <p className="text-[11px] text-danger mt-0.5">
                                          Lưu ý: chứa nguyên liệu không thích ({dish.matchedDisliked.join(', ')})
                                        </p>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-7 sm:pl-0">
                                    <div className="text-right">
                                      <div className="font-mono text-xs font-bold text-ink">
                                        ${dish.selling_price.toFixed(2)}
                                      </div>
                                    </div>
                                    <div className="text-right min-w-[54px]">
                                      <div className="text-[11px] font-mono text-ink-3">Cᵢ*</div>
                                      <div className="font-mono text-xs font-bold text-brand">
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
                          <div className="px-4 py-2 border-t border-mist bg-panel text-center">
                            <button
                              type="button"
                              onClick={() => setShowAllDishes((v) => !v)}
                              className="text-xs font-semibold text-brand hover:underline cursor-pointer"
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

                <section className="bg-white border border-line rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(19,36,28,0.03)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Calculator className="w-4 h-4 text-brand" />
                      <h2 className="text-sm font-bold text-ink">
                        {inspectorStage === 'dish'
                          ? 'Công thức chuẩn hóa Tầng 1 (G1–G7)'
                          : 'Công thức chuẩn hóa Tầng 2 (K1–K5)'}
                      </h2>
                    </div>
                    {matrixResult.spearmanRho !== null && (
                      <span className="text-xs font-mono text-ink-3">
                        Tương quan Tầng 1 ρ(TOPSIS, WSM) = {matrixResult.spearmanRho.toFixed(3)}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-ink-2 leading-relaxed">
                    {inspectorStage === 'dish' ? (
                      <>
                        <strong>Tầng 1 (Món lẻ {dssData.menu.length}×7):</strong> Lọc cứng HỘI → chuẩn hóa{' '}
                        <span className="font-mono text-ink">rᵢⱼ ∈ [0, 1]</span> → nhân trọng số{' '}
                        <span className="font-mono text-ink">vᵢⱼ = rᵢⱼ · wⱼ</span> → TOPSIS{' '}
                        <span className="font-mono text-ink">Cᵢ*</span> để chọn Top-K món theo từng danh mục.
                      </>
                    ) : (
                      <>
                        <strong>Tầng 2 (Tổ hợp Combo):</strong> Sinh tổ hợp thỏa ngân sách & khẩu phần → chuẩn hóa 5 tiêu chí{' '}
                        <span className="font-mono text-ink">K1–K5</span> → TOPSIS{' '}
                        <span className="font-mono text-ink">Cₖ*</span> để xếp hạng toàn bộ combo khả thi.
                      </>
                    )}
                  </p>

                  <div role="region" aria-label="Bảng công thức" tabIndex={0} className="overflow-x-auto rounded-lg border border-line">
                    <table className="w-full text-xs border-collapse tabular-nums">
                      <thead>
                        <tr className="bg-canvas border-b border-line text-ink-3">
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
                      <tbody className="divide-y divide-mist">
                        {(inspectorStage === 'dish' ? CRITERIA_META : COMBO_CRITERIA_META).map((c) => {
                          const weightVal =
                            inspectorStage === 'dish'
                              ? (matrixResult.normWeights[c.key] || 0) * 100
                              : (comboResult.comboWeights[c.key] || 0) * 100;
                          return (
                            <tr key={c.id}>
                              <td className="py-1.5 px-2.5 font-semibold text-ink whitespace-nowrap">
                                {c.id} · {c.name}
                              </td>
                              <td className="py-1.5 px-2.5 font-mono text-[11px] text-ink-2">
                                {c.formula}
                              </td>
                              <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-brand">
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
                  {/* Dual-Mode Radar Comparison (Combo K1–K5 | Dish G1–G7) */}
                  <section className="bg-white border border-line rounded-xl overflow-hidden flex flex-col min-h-0">
                    <div className="px-4 py-2.5 border-b border-line bg-panel flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-brand" />
                        <h2 className="text-sm font-bold text-ink">
                          {radarMode === 'combo'
                            ? `Biểu đồ Radar Combo K1–K5 (${checkedCombos.length}/4 đã chọn)`
                            : `Biểu đồ Radar Món lẻ G1–G7 (${checkedDishes.length}/4 đã chọn)`}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Segmented
                          label="Dữ liệu radar"
                          className="shrink-0 !flex-nowrap whitespace-nowrap"
                          value={radarMode}
                          onChange={setRadarMode}
                          options={[
                            { id: 'dish', label: 'Món lẻ' },
                            { id: 'combo', label: 'Combo' },
                          ]}
                        />

                        {matrixResult.spearmanRho !== null && (
                          <span className="text-xs font-mono text-ink-3 hidden sm:inline">
                            ρ(TOPSIS, WSM) = {matrixResult.spearmanRho.toFixed(3)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div role="region" aria-label="Biểu đồ radar" tabIndex={0} className="p-4 min-h-0 overflow-y-auto">
                      <RadarChart
                        mode={radarMode}
                        combos={checkedCombos}
                        dishes={checkedDishes}
                      />
                    </div>
                  </section>
            </div>
          </div>
      </main>

      {/* Modals */}
      {showMenuModal && (
        <RestaurantMenuModal onClose={() => setShowMenuModal(false)} menu={dssData.menu} />
      )}

      {activeDetailCombo && (
        <ScenarioDetailModal
          scenario={activeDetailCombo}
          config={config}
          onClose={() => setDetailComboId(null)}
        />
      )}
    </div>
  );
}
