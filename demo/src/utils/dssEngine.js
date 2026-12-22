/**
 * Menu-DSS Two-Stage Hybrid Multi-Criteria Decision Support Engine
 * Aligned with SoICT-HeTGQD Lecture Slides (81-114):
 * - Stage 1 (Dish-level): Conjunctive Filter (HỘI, Slides 86-87) + Suitability Matrix r_ij (Slides 81-82)
 *   + Level-1 TOPSIS C_i* (Slides 91-92) & WSM d_i (Slides 87, 114)
 * - Stage 2 (Combo-level): Pruned Combinatorial Meal Generation by Category Structure + Budget/Serving Constraints
 * - Stage 3 (Combo Ranking): Level-2 Decision Matrix R^combo (M x 5) + Level-2 TOPSIS C_k*^combo
 */

export const ALLERGEN_OPTIONS = [
  'Dairy',
  'Gluten',
  'Eggs',
  'Shellfish',
  'Fish',
  'Peanuts',
  'Tree Nuts',
  'Soy',
];

export const DIETARY_OPTIONS = [
  { value: 'Normal', label: 'Bình thường' },
  { value: 'Veg', label: 'Ăn chay (Veg)' },
  { value: 'Vegan', label: 'Thuần chay (Vegan)' },
  { value: 'Diet', label: 'Ăn kiêng (Healthy)' },
  { value: 'Meat Lover', label: 'Thích ăn thịt' },
  { value: 'Spicy Lover', label: 'Thích ăn cay' },
];

export const MEAL_TYPE_OPTIONS = [
  { value: 'Breakfast', label: 'Bữa sáng' },
  { value: 'Lunch', label: 'Bữa trưa' },
  { value: 'Dinner', label: 'Bữa tối' },
  { value: 'Snack', label: 'Ăn nhẹ' },
];

export const CUISINE_OPTIONS = [
  'Italian',
  'Western',
  'Southeast Asian',
  'Indian',
  'Chinese',
  'Cafe',
  'Asian',
];

export const CRITERIA_META = [
  {
    id: 'G1',
    key: 'r_price',
    weightKey: 'wPrice',
    shortLabel: 'G1 Giá',
    name: 'Phù hợp Giá tiền',
    type: 'Giá (Slide 81)',
    color: 'var(--color-brand)',
    formula: 'p_i ≤ B: 1 - 0.5(p_i/B); p_i > B: 0.5(B/p_i) với B = Budget/Người',
  },
  {
    id: 'G2',
    key: 'r_wait',
    weightKey: 'wWait',
    shortLabel: 'G2 Chờ',
    name: 'Thời gian chờ',
    type: 'Giá (Slide 81)',
    color: 'var(--color-brand)',
    formula: 'max(0, 1 - prep_time / max_wait_time)',
  },
  {
    id: 'G3',
    key: 'r_cal',
    weightKey: 'wCal',
    shortLabel: 'G3 Calo',
    name: 'Cân bằng Calo',
    type: 'Không đơn điệu (Slide 82)',
    color: 'var(--color-brand)',
    formula: 'exp(-(kcal_per_person - x_0)² / (2σ²)), σ = 220 kcal',
  },
  {
    id: 'G4',
    key: 'r_taste',
    weightKey: 'wTaste',
    shortLabel: 'G4 Gu',
    name: 'Khẩu vị & Ẩm thực',
    type: 'Định tính (Slide 82)',
    color: 'var(--color-brand)',
    formula: '0.50 + 0.35(Hợp ẩm thực) + 0.15(Hợp gu) - 0.40(Chứa món ghét)',
  },
  {
    id: 'G5',
    key: 'r_rating',
    weightKey: 'wRating',
    shortLabel: 'G5 Sao',
    name: 'Đánh giá (Rating)',
    type: 'Lợi ích (Slide 81)',
    color: 'var(--color-brand)',
    formula: '(rating - 3.5) / (5.0 - 3.5)',
  },
  {
    id: 'G6',
    key: 'r_popular',
    weightKey: 'wPopular',
    shortLabel: 'G6 Bán',
    name: 'Độ phổ biến (Best-seller)',
    type: 'Lợi ích (Slide 81)',
    color: 'var(--color-brand)',
    formula: 'units_sold / max(units_sold)',
  },
  {
    id: 'G7',
    key: 'r_portion',
    weightKey: 'wPortion',
    shortLabel: 'G7 Phần',
    name: 'Phù hợp Khẩu phần',
    type: 'Tỷ lệ khẩu phần',
    color: 'var(--color-brand)',
    formula: 'serving_size ≤ party_size ? 1.0 : party_size / serving_size',
  },
];

export const COMBO_CRITERIA_META = [
  {
    id: 'K1',
    key: 'c_price',
    shortLabel: 'K1 Giá',
    name: 'Hiệu quả Chi phí',
    type: 'Giá (Slide 81)',
    color: 'var(--color-brand)',
    formula: '1 - 0.5 * (Σp_i / Budget_total)',
  },
  {
    id: 'K2',
    key: 'c_cal',
    shortLabel: 'K2 Calo',
    name: 'Cân bằng Calo bữa ăn',
    type: 'Không đơn điệu (Slide 82)',
    color: 'var(--color-brand)',
    formula: 'exp(-(Σkcal_i/P - x_0)² / (2σ²))',
  },
  {
    id: 'K3',
    key: 'c_quality',
    shortLabel: 'K3 Chất lượng',
    name: 'Chất lượng TB (Tầng 1)',
    type: 'Lợi ích (Slide 81)',
    color: 'var(--color-brand)',
    formula: 'mean(C_i* của các món trong combo)',
  },
  {
    id: 'K4',
    key: 'c_diversity',
    shortLabel: 'K4 Đa dạng',
    name: 'Cấu trúc & Hợp gu ẩm thực',
    type: 'Lợi ích (Slide 81)',
    color: 'var(--color-brand)',
    formula: '0.55*(|Cat|/4) + 0.45*(Tỷ lệ khớp favorite_cuisines hoặc |Cuisine|/|S|)',
  },
  {
    id: 'K5',
    key: 'c_popular',
    shortLabel: 'K5 Phổ biến',
    name: 'Độ phổ biến (Best-seller)',
    type: 'Lợi ích (Slide 81)',
    color: 'var(--color-brand)',
    formula: 'mean(r_i6 của các món trong combo)',
  },
];

function parseList(str) {
  if (!str || str === 'None') return [];
  return str
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s && s !== 'none');
}

function round3(x) {
  return Math.round(x * 1000) / 1000;
}

function round4(x) {
  return Math.round(x * 10000) / 10000;
}

export function getTargetCalories(config) {
  if (config.dietaryPreference === 'Diet') return 450;
  if (config.mealType === 'Snack') return 300;
  if (config.mealType === 'Breakfast') return 420;
  if (config.dietaryPreference === 'Meat Lover') return 750;
  return 620;
}

export function normalizeWeights(weights) {
  const sum = CRITERIA_META.reduce((acc, c) => acc + (Number(weights[c.weightKey]) || 0), 0) || 1;
  const out = {};
  for (const c of CRITERIA_META) {
    out[c.key] = (Number(weights[c.weightKey]) || 0) / sum;
  }
  return out;
}

/**
 * Convert arbitrary non-negative weight map into integer percentages summing to 100.
 */
export function distributeToHundred(rawMap, keys) {
  const safeVals = keys.map((k) => Math.max(0, Number(rawMap[k]) || 0));
  const total = safeVals.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    const base = Math.floor(100 / keys.length);
    const rem = 100 - base * keys.length;
    const out = {};
    keys.forEach((k, idx) => {
      out[k] = base + (idx < rem ? 1 : 0);
    });
    return out;
  }

  const exact = safeVals.map((v) => (v / total) * 100);
  const floored = exact.map((v) => Math.floor(v));
  let remainder = 100 - floored.reduce((a, b) => a + b, 0);
  const byFrac = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    floored[byFrac[i % byFrac.length].idx] += 1;
  }

  const out = {};
  keys.forEach((k, idx) => {
    out[k] = floored[idx];
  });
  return out;
}

/**
 * Adjust a single weight while keeping locked weights fixed and total sum = 100.
 */
export function adjustLockedWeights(currentWeights, changedKey, newValue, lockedKeys = []) {
  const keys = CRITERIA_META.map((c) => c.weightKey);
  const lockedSet = new Set(lockedKeys);
  const unlockedOthers = keys.filter((k) => k !== changedKey && !lockedSet.has(k));

  const lockedSum = keys
    .filter((k) => k !== changedKey && lockedSet.has(k))
    .reduce((acc, k) => acc + (Number(currentWeights[k]) || 0), 0);

  const maxAllowed = Math.max(0, 100 - lockedSum);
  const clampedNew = Math.max(0, Math.min(maxAllowed, Math.round(Number(newValue) || 0)));

  if (unlockedOthers.length === 0) {
    return { ...currentWeights, [changedKey]: maxAllowed };
  }

  const remainingBudget = Math.max(0, 100 - lockedSum - clampedNew);
  const currentOtherSum = unlockedOthers.reduce(
    (acc, k) => acc + Math.max(0, Number(currentWeights[k]) || 0),
    0
  );

  const rawUnlocked = {};
  if (currentOtherSum <= 0) {
    unlockedOthers.forEach((k) => {
      rawUnlocked[k] = 1;
    });
  } else {
    unlockedOthers.forEach((k) => {
      rawUnlocked[k] = Math.max(0, Number(currentWeights[k]) || 0);
    });
  }

  // Scale unlockedOthers to sum to remainingBudget
  const rawTotal = Object.values(rawUnlocked).reduce((a, b) => a + b, 0) || 1;
  const exact = unlockedOthers.map((k) => (rawUnlocked[k] / rawTotal) * remainingBudget);
  const floored = exact.map((v) => Math.floor(v));
  let rem = remainingBudget - floored.reduce((a, b) => a + b, 0);
  const byFrac = exact
    .map((v, idx) => ({ idx, frac: v - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);
  for (let i = 0; i < rem; i++) {
    floored[byFrac[i % byFrac.length].idx] += 1;
  }

  const next = { ...currentWeights, [changedKey]: clampedNew };
  unlockedOthers.forEach((k, idx) => {
    next[k] = floored[idx];
  });
  return next;
}

/**
 * Rank Order Centroid (ROC) weights from an ordered list of weightKeys (rank 1 -> rank n).
 */
export function calculateRocWeights(orderedWeightKeys) {
  const n = orderedWeightKeys.length;
  const raw = {};
  orderedWeightKeys.forEach((key, idx) => {
    const rank = idx + 1;
    let sum = 0;
    for (let j = rank; j <= n; j++) {
      sum += 1 / j;
    }
    raw[key] = sum / n;
  });
  return distributeToHundred(raw, orderedWeightKeys);
}

/**
 * Convert 1-5 Likert importance scores into normalized integer weights summing to 100.
 */
export function likertToWeights(likertMap) {
  const keys = CRITERIA_META.map((c) => c.weightKey);
  return distributeToHundred(likertMap, keys);
}

/**
 * Derive normalized 5-criterion Combo weights from the 7 user weights.
 */
export function deriveComboWeights(normW) {
  const raw = {
    c_price: normW.r_price,
    c_cal: normW.r_cal,
    c_quality: normW.r_taste + normW.r_rating + normW.r_wait * 0.5,
    c_diversity: normW.r_portion + normW.r_wait * 0.5 + 0.08,
    c_popular: normW.r_popular,
  };
  const sum = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  const out = {};
  for (const k of Object.keys(raw)) {
    out[k] = raw[k] / sum;
  }
  return out;
}

/**
 * STAGE 1: Dish-level Hard Filter (HỘI) + Suitability Matrix r_ij (39 x 7) + Level-1 TOPSIS & WSM
 */
export function evaluateDecisionMatrix(menu, config) {
  const userAllergies = config.allergies.map((a) => a.toLowerCase());
  const dislikedList = parseList(config.dislikedIng);
  const favCuisines = config.favoriteCuisines.map((c) => c.toLowerCase());

  const budgetPerPerson = Math.max(config.budgetLimit / Math.max(config.partySize, 1), 1);
  const maxWait = Math.max(config.maxWaitTime, 1);
  const targetKcal = getTargetCalories(config);
  const sigmaKcal = 220;
  const maxUnitsSold = Math.max(...menu.map((d) => d.units_sold || 1), 1);

  const normW = normalizeWeights(config.weights);

  const evaluated = menu.map((dish) => {
    const reasons = [];

    if (!dish.is_available) {
      reasons.push('Hết hàng');
    }

    const dishAllergens = parseList(dish.allergens);
    const matchedAllergens = dishAllergens.filter((a) => userAllergies.includes(a));
    if (matchedAllergens.length > 0) {
      reasons.push(`Dị ứng: ${matchedAllergens.join(', ')}`);
    }

    if (config.dietaryPreference === 'Vegan' && dish.food_type !== 'Vegan') {
      reasons.push('Không thuần chay');
    } else if (
      config.dietaryPreference === 'Veg' &&
      dish.food_type !== 'Veg' &&
      dish.food_type !== 'Vegan'
    ) {
      reasons.push('Món mặn');
    }

    const ingLower = (dish.ingredients || '').toLowerCase();
    const matchedDisliked = dislikedList.filter((d) => ingLower.includes(d));
    if (config.strictDisliked && matchedDisliked.length > 0) {
      reasons.push(`Chứa: ${matchedDisliked.join(', ')}`);
    }

    // G1: Price vs budget per person
    const p = dish.selling_price / Math.max(dish.serving_size, 1);
    const r_price =
      p <= budgetPerPerson
        ? 1 - 0.5 * (p / budgetPerPerson)
        : Math.max(0, 0.5 * (budgetPerPerson / p));

    // G2: Wait time vs maxWaitTime
    const r_wait = Math.max(0, Math.min(1, 1 - dish.prep_time_min / maxWait));

    // G3: Non-monotonic Gaussian calories suitability (Slide 82)
    const kcalPerPerson = dish.calories / Math.max(dish.serving_size, 1);
    const z = (kcalPerPerson - targetKcal) / sigmaKcal;
    const r_cal = Math.exp(-0.5 * z * z);

    // G4: Qualitative taste & preference matching (Slide 82)
    let tasteVal = 0.5;
    if (favCuisines.includes((dish.cuisine_type || '').toLowerCase())) {
      tasteVal += 0.35;
    }
    if (config.dietaryPreference === 'Meat Lover' && dish.food_type === 'Non-Veg') {
      tasteVal += 0.15;
    } else if (
      config.dietaryPreference === 'Spicy Lover' &&
      (dish.spice_level === 'Medium' || dish.spice_level === 'Spicy')
    ) {
      tasteVal += 0.15;
    } else if (config.dietaryPreference === 'Diet' && kcalPerPerson <= 500) {
      tasteVal += 0.15;
    }
    if (matchedDisliked.length > 0) {
      tasteVal -= 0.4;
    }
    const r_taste = Math.max(0, Math.min(1, tasteVal));

    // G5: Rating (Benefit, Slide 81)
    const r_rating = Math.max(0, Math.min(1, (dish.customer_rating - 3.5) / 1.5));

    // G6: Best-seller popularity (Benefit, Slide 81)
    const r_popular = Math.max(0, Math.min(1, dish.units_sold / maxUnitsSold));

    // G7: Serving size vs party size
    const r_portion =
      dish.serving_size <= config.partySize
        ? 1.0
        : Math.max(0.2, config.partySize / dish.serving_size);

    const r = {
      r_price: round3(r_price),
      r_wait: round3(r_wait),
      r_cal: round3(r_cal),
      r_taste: round3(r_taste),
      r_rating: round3(r_rating),
      r_popular: round3(r_popular),
      r_portion: round3(r_portion),
    };

    const v = {};
    let wsmVal = 0;
    for (const c of CRITERIA_META) {
      const vij = r[c.key] * normW[c.key];
      v[c.key] = round4(vij);
      wsmVal += vij;
    }

    return {
      ...dish,
      isEligible: reasons.length === 0,
      excludeReasons: reasons,
      hasDislikedIng: matchedDisliked.length > 0,
      matchedDisliked,
      r,
      v,
      wsmScore: round3(wsmVal),
      wsmPct: Math.round(wsmVal * 1000) / 10,
      dPlus: 0,
      dMinus: 0,
      topsisC: 0,
      topsisScore: 0,
      topsisRank: null,
      wsmRank: null,
    };
  });

  const valid = evaluated.filter((d) => d.isEligible);
  const excluded = evaluated.filter((d) => !d.isEligible);

  const excludeReasonSummary = {
    unavailable: 0,
    waitTime: 0,
    allergy: 0,
    dietary: 0,
    disliked: 0,
  };
  for (const d of excluded) {
    for (const reason of d.excludeReasons) {
      if (reason.startsWith('Hết hàng')) excludeReasonSummary.unavailable += 1;
      else if (reason.startsWith('Chờ')) excludeReasonSummary.waitTime += 1;
      else if (reason.startsWith('Dị ứng')) excludeReasonSummary.allergy += 1;
      else if (reason === 'Không thuần chay' || reason === 'Món mặn') excludeReasonSummary.dietary += 1;
      else if (reason.startsWith('Chứa:')) excludeReasonSummary.disliked += 1;
    }
  }

  const idealBest = {};
  const idealWorst = {};

  if (valid.length > 0) {
    for (const c of CRITERIA_META) {
      const vals = valid.map((d) => d.v[c.key]);
      idealBest[c.key] = Math.max(...vals);
      idealWorst[c.key] = Math.min(...vals);
    }

    for (const dish of valid) {
      let sumPlus = 0;
      let sumMinus = 0;
      for (const c of CRITERIA_META) {
        sumPlus += (dish.v[c.key] - idealBest[c.key]) ** 2;
        sumMinus += (dish.v[c.key] - idealWorst[c.key]) ** 2;
      }
      const sPlus = Math.sqrt(sumPlus);
      const sMinus = Math.sqrt(sumMinus);
      const ci = sPlus + sMinus === 0 ? 0.5 : sMinus / (sPlus + sMinus);

      dish.dPlus = round4(sPlus);
      dish.dMinus = round4(sMinus);
      dish.topsisC = round3(ci);
      dish.topsisScore = Math.round(ci * 1000) / 10;
    }

    valid.sort((a, b) => b.topsisC - a.topsisC || b.wsmScore - a.wsmScore);
    valid.forEach((d, idx) => {
      d.topsisRank = idx + 1;
    });

    const wsmSorted = [...valid].sort((a, b) => b.wsmScore - a.wsmScore);
    wsmSorted.forEach((d, idx) => {
      d.wsmRank = idx + 1;
    });
  }

  let spearmanRho = null;
  if (valid.length >= 2) {
    const n = valid.length;
    const sumD2 = valid.reduce((acc, d) => acc + (d.topsisRank - d.wsmRank) ** 2, 0);
    spearmanRho = Math.round((1 - (6 * sumD2) / (n * (n * n - 1))) * 1000) / 1000;
  }

  return {
    allRows: [...valid, ...excluded],
    valid,
    excluded,
    excludeReasonSummary,
    normWeights: normW,
    idealBest,
    idealWorst,
    targetKcal,
    budgetPerPerson: Math.round(budgetPerPerson * 100) / 100,
    spearmanRho,
  };
}

/**
 * STAGE 2 & 3: Pruned Combinatorial Meal Generation + Level-2 TOPSIS Combo Ranking
 */
export function generateAndRankCombos(matrixResult, config) {
  const { valid, normWeights, targetKcal } = matrixResult;
  let comboWeights = deriveComboWeights(normWeights);

  if (config.customComboWeights) {
    const customSum = COMBO_CRITERIA_META.reduce(
      (acc, c) => acc + Math.max(0, Number(config.customComboWeights[c.key]) || 0),
      0
    );
    if (customSum > 0) {
      const normalizedCustom = {};
      for (const c of COMBO_CRITERIA_META) {
        normalizedCustom[c.key] =
          Math.max(0, Number(config.customComboWeights[c.key]) || 0) / customSum;
      }
      comboWeights = normalizedCustom;
    }
  }

  if (valid.length === 0) {
    return { combos: [], totalFeasible: 0, comboWeights, comboIdealBest: {}, comboIdealWorst: {} };
  }

  // Group eligible dishes into 4 category buckets (keeping top-K per bucket to prevent blowup)
  const mains = valid.filter((d) => d.category === 'Main Course').slice(0, 6);
  const apps = valid.filter((d) => d.category === 'Appetizer').slice(0, 4);
  const bevs = valid.filter((d) => d.category === 'Beverage').slice(0, 4);
  const dess = valid.filter((d) => d.category === 'Dessert').slice(0, 3);

  const P = Math.max(1, config.partySize);
  const B = Math.max(1, config.budgetLimit);
  const isLightMeal = config.mealType === 'Snack' || config.mealType === 'Breakfast';

  // Step 2a: Generate main-food subsets covering party_size servings
  const primarySets = [];
  const mainPool = isLightMeal ? [...apps, ...dess, ...mains.slice(0, 2)] : [...mains, ...apps.slice(0, 2)];

  function buildPrimary(startIdx, current, cost, servings) {
    if (primarySets.length >= 45) return;
    if (servings >= P && current.length >= 1) {
      primarySets.push({ items: [...current], cost, servings });
      // Don't keep adding indefinitely once party size is covered
      if (servings >= P + 1 || current.length >= Math.min(P + 1, 4)) return;
    }
    if (current.length >= Math.min(P + 1, 4)) return;

    for (let i = startIdx; i < mainPool.length; i++) {
      const dish = mainPool[i];
      if (cost + dish.selling_price > B) continue;
      current.push(dish);
      buildPrimary(i + 1, current, cost + dish.selling_price, servings + dish.serving_size);
      current.pop();
    }
  }

  buildPrimary(0, [], 0, 0);

  // Fallback if budget was too tight to cover full party_size
  if (primarySets.length === 0) {
    const cheapest = [...valid].sort((a, b) => a.selling_price - b.selling_price)[0];
    primarySets.push({ items: [cheapest], cost: cheapest.selling_price, servings: cheapest.serving_size });
  }

  // Step 2b: Pair primary sets with optional Appetizer / Beverage / Dessert (pruned by budget)
  const rawCombos = [];
  const seenSignatures = new Set();

  const appChoices = isLightMeal ? [null] : [null, ...apps.slice(0, 3)];
  const bevChoices = [null, ...bevs.slice(0, 3)];
  const desChoices = isLightMeal ? [null] : [null, ...dess.slice(0, 2)];

  for (const pSet of primarySets) {
    const pIds = new Set(pSet.items.map((d) => d.id));
    for (const app of appChoices) {
      if (app && pIds.has(app.id)) continue;
      const cost1 = pSet.cost + (app ? app.selling_price : 0);
      if (cost1 > B && pSet.cost <= B) continue;

      for (const bev of bevChoices) {
        if (bev && pIds.has(bev.id)) continue;
        const cost2 = cost1 + (bev ? bev.selling_price : 0);
        if (cost2 > B && pSet.cost <= B) continue;

        for (const des of desChoices) {
          if (des && pIds.has(des.id)) continue;
          const totalCost = cost2 + (des ? des.selling_price : 0);
          if (totalCost > B && pSet.cost <= B) continue;

          const items = [...pSet.items];
          if (app) items.push(app);
          if (bev) items.push(bev);
          if (des) items.push(des);

          const sig = items
            .map((d) => d.id)
            .sort((a, b) => a - b)
            .join('-');
          if (seenSignatures.has(sig)) continue;
          seenSignatures.add(sig);

          rawCombos.push(items);
          if (rawCombos.length >= 240) break;
        }
        if (rawCombos.length >= 240) break;
      }
      if (rawCombos.length >= 240) break;
    }
    if (rawCombos.length >= 240) break;
  }

  // Step 3: Level-2 Decision Matrix R^combo (M x 5) & Level-2 TOPSIS
  const sigmaKcal = 220;
  const favCuisines = (config.favoriteCuisines || []).map((c) => c.toLowerCase());
  const comboRows = rawCombos.map((items, idx) => {
    const totalCost = items.reduce((s, d) => s + d.selling_price, 0);
    const totalCalories = items.reduce((s, d) => s + d.calories, 0);
    const kcalPerPerson = totalCalories / P;
    const avgRating = items.reduce((s, d) => s + d.customer_rating, 0) / items.length;
    const avgDishTopsis = items.reduce((s, d) => s + d.topsisC, 0) / items.length;
    const avgPopular = items.reduce((s, d) => s + d.r.r_popular, 0) / items.length;
    const totalUnitsSold = items.reduce((s, d) => s + d.units_sold, 0);
    const maxPrepTime = Math.max(...items.map((d) => d.prep_time_min));
    const totalServings = items.reduce((s, d) => s + d.serving_size, 0);
    const uniqueCategories = new Set(items.map((d) => d.category)).size;
    const uniqueCuisines = new Set(items.map((d) => d.cuisine_type)).size;

    // If user specified favorite cuisines, reward staying within those cuisines rather than forcing random mixing
    const cuisineFitRatio =
      favCuisines.length > 0
        ? items.filter((d) => favCuisines.includes((d.cuisine_type || '').toLowerCase())).length /
          Math.max(items.length, 1)
        : uniqueCuisines / Math.max(items.length, 1);

    // K1..K5 in [0, 1]
    const c_price =
      totalCost <= B ? 1 - 0.5 * (totalCost / B) : Math.max(0, 0.5 * (B / totalCost));
    const z = (kcalPerPerson - targetKcal) / sigmaKcal;
    const c_cal = Math.exp(-0.5 * z * z);
    const c_quality = avgDishTopsis;
    const c_diversity = Math.min(
      1,
      0.55 * (uniqueCategories / 4) + 0.45 * cuisineFitRatio
    );
    const c_popular = avgPopular;

    const r = {
      c_price: round3(c_price),
      c_cal: round3(c_cal),
      c_quality: round3(c_quality),
      c_diversity: round3(c_diversity),
      c_popular: round3(c_popular),
    };

    const v = {};
    for (const c of COMBO_CRITERIA_META) {
      v[c.key] = round4(r[c.key] * comboWeights[c.key]);
    }

    // 5-axis Radar scores (0-100) aligned with K1..K5 criteria
    const radar = {
      cost: Math.max(15, Math.min(100, Math.round(r.c_price * 100))),
      nutrition: Math.max(20, Math.min(100, Math.round(r.c_cal * 100))),
      quality: Math.max(20, Math.min(100, Math.round(r.c_quality * 100))),
      diversity: Math.max(20, Math.min(100, Math.round(r.c_diversity * 100))),
      popular: Math.max(15, Math.min(100, Math.round(r.c_popular * 100))),
    };

    const comboSignature = items
      .map((d) => d.id)
      .sort((a, b) => a - b)
      .join('-');

    return {
      comboId: comboSignature,
      comboSignature,
      items,
      totalCost: Math.round(totalCost * 100) / 100,
      budgetUsedPct: Math.round((totalCost / B) * 100),
      overBudget: totalCost > B,
      totalCalories,
      kcalPerPerson: Math.round(kcalPerPerson),
      avgRating: Math.round(avgRating * 100) / 100,
      avgDishTopsis: round3(avgDishTopsis),
      totalUnitsSold,
      maxPrepTime,
      totalServings,
      uniqueCategories,
      uniqueCuisines,
      r,
      v,
      dPlus: 0,
      dMinus: 0,
      comboTopsisC: 0,
      avgTopsis: 0, // 0..100 for compatibility with ScenarioDetailModal
      comboRank: 0,
      tags: [],
      radar,
    };
  });

  // Level-2 TOPSIS ideal solutions A+ and A-
  const comboIdealBest = {};
  const comboIdealWorst = {};
  for (const c of COMBO_CRITERIA_META) {
    const vals = comboRows.map((row) => row.v[c.key]);
    comboIdealBest[c.key] = Math.max(...vals);
    comboIdealWorst[c.key] = Math.min(...vals);
  }

  for (const row of comboRows) {
    let sPlus = 0;
    let sMinus = 0;
    for (const c of COMBO_CRITERIA_META) {
      sPlus += (row.v[c.key] - comboIdealBest[c.key]) ** 2;
      sMinus += (row.v[c.key] - comboIdealWorst[c.key]) ** 2;
    }
    const dP = Math.sqrt(sPlus);
    const dM = Math.sqrt(sMinus);
    const ci = dP + dM === 0 ? 0.5 : dM / (dP + dM);
    row.dPlus = round4(dP);
    row.dMinus = round4(dM);
    row.comboTopsisC = round3(ci);
    row.avgTopsis = Math.round(ci * 1000) / 10;
  }

  comboRows.sort((a, b) => b.comboTopsisC - a.comboTopsisC || a.totalCost - b.totalCost);
  comboRows.forEach((row, idx) => {
    row.comboRank = idx + 1;
    row.title = `Combo #${idx + 1}`;
    row.subtitle = `${row.items.length} món · ${row.uniqueCategories} nhóm · ${row.uniqueCuisines} nền ẩm thực`;
  });

  // Tag standout combos across the full ranked pool (without reducing to a single forced winner)
  if (comboRows.length > 0) {
    comboRows[0].tags.push('Top TOPSIS');

    const cheapest = [...comboRows].sort((a, b) => a.totalCost - b.totalCost)[0];
    if (cheapest && !cheapest.tags.includes('Rẻ nhất')) cheapest.tags.push('Rẻ nhất');

    const highestRated = [...comboRows].sort(
      (a, b) => b.avgRating - a.avgRating || b.uniqueCategories - a.uniqueCategories
    )[0];
    if (highestRated && !highestRated.tags.includes('Rating cao nhất')) {
      highestRated.tags.push('Rating cao nhất');
    }

    const bestSeller = [...comboRows].sort((a, b) => b.totalUnitsSold - a.totalUnitsSold)[0];
    if (bestSeller && !bestSeller.tags.includes('Best-seller')) {
      bestSeller.tags.push('Best-seller');
    }
  }

  return {
    combos: comboRows,
    totalFeasible: comboRows.length,
    comboWeights,
    comboIdealBest,
    comboIdealWorst,
  };
}
