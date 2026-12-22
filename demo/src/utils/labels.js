/** Vietnamese display labels for dataset values. The engine keeps using the raw values. */
const LABELS = {
  Appetizer: 'Khai vị',
  'Main Course': 'Món chính',
  Beverage: 'Đồ uống',
  Dessert: 'Tráng miệng',

  Dairy: 'Sữa',
  Eggs: 'Trứng',
  Shellfish: 'Hải sản có vỏ',
  Fish: 'Cá',
  Peanuts: 'Đậu phộng',
  'Tree Nuts': 'Các loại hạt',
  Soy: 'Đậu nành',

  Italian: 'Ý',
  Western: 'Âu Mỹ',
  'Southeast Asian': 'Đông Nam Á',
  Indian: 'Ấn Độ',
  Chinese: 'Trung Hoa',
  Asian: 'Châu Á',

  Vegan: 'Thuần chay',
  Veg: 'Chay',
  'Non-Veg': 'Món mặn',

  Mild: 'Nhẹ',
  Medium: 'Vừa',
  Spicy: 'Cay nhiều',
};

const BY_LOWERCASE = new Map(Object.entries(LABELS).map(([k, v]) => [k.toLowerCase(), v]));

export function labelOf(value) {
  return BY_LOWERCASE.get(String(value).trim().toLowerCase()) ?? value;
}

export function labelList(value) {
  return String(value).split(',').map(labelOf).join(', ');
}

/** Engine reasons look like "Dị ứng: eggs, fish"; translate only the allergen list. */
export function labelReason(reason) {
  const prefix = 'Dị ứng: ';
  return reason.startsWith(prefix) ? prefix + labelList(reason.slice(prefix.length)) : reason;
}
