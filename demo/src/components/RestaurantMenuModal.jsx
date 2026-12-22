import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  Flame,
  Search,
  ShieldAlert,
  Star,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import Dialog from './Dialog';
import { labelList, labelOf } from '../utils/labels';

const CATEGORIES = ['Tất cả', 'Appetizer', 'Main Course', 'Dessert', 'Beverage'];

export default function RestaurantMenuModal({ onClose, menu }) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((d) => {
      const catOk = activeCategory === 'Tất cả' || d.category === activeCategory;
      const searchOk =
        !q ||
        d.dish_name.toLowerCase().includes(q) ||
        d.ingredients.toLowerCase().includes(q) ||
        d.cuisine_type.toLowerCase().includes(q) ||
        labelOf(d.cuisine_type).toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [menu, search, activeCategory]);

  return (
    <Dialog labelledBy="menu-title" onClose={onClose} className="max-w-5xl max-h-[88dvh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line bg-panel flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-brand" />
            <div>
              <h2 id="menu-title" className="text-lg font-bold text-ink">
                Thực đơn nhà hàng ({menu.length} món)
              </h2>
              <p className="text-xs text-ink-2">
                Tra cứu giá bán, nguyên liệu, chất gây dị ứng, calo, độ no, khẩu phần và lượt gọi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-ink-2 hover:bg-mist hover:text-ink cursor-pointer"
            aria-label="Đóng thực đơn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Filters */}
        <div className="px-6 py-3 border-b border-mist flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-brand text-white border-brand'
                    : 'bg-canvas text-ink-2 border-line-strong hover:border-brand'
                }`}
              >
                {labelOf(cat)}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-ink-3 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Tìm món"
              placeholder="Tìm tên món, nguyên liệu..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-line-strong bg-canvas text-xs text-ink placeholder-ink-3"
            />
          </div>
        </div>

        {/* Dish Grid */}
        <div role="region" aria-label="Danh sách món" tabIndex={0} className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4 bg-canvas">
          {filtered.length === 0 && (
            <div className="md:col-span-2 py-10 text-center text-sm text-ink-2">
              <p>Không tìm thấy món nào khớp với bộ lọc.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('Tất cả');
                }}
                className="mt-3 px-3 py-1.5 rounded-lg border border-line-strong bg-white text-xs font-semibold text-brand hover:bg-mist cursor-pointer"
              >
                Xóa tìm kiếm và bộ lọc
              </button>
            </div>
          )}
          {filtered.map((dish) => (
            <div
              key={dish.id}
              className={`bg-white border rounded-xl p-4 flex flex-col justify-between ${
                dish.is_available ? 'border-line' : 'border-amber-line bg-amber-tint'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-ink">{dish.dish_name}</h3>
                      {!dish.is_available && (
                        <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-danger-tint text-danger">
                          Tạm hết hàng
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-ink-3 mt-0.5 flex flex-wrap gap-x-1.5">
                      <span>{labelOf(dish.category)}</span>
                      <span>·</span>
                      <span>{labelOf(dish.cuisine_type)}</span>
                      <span>·</span>
                      <span>{labelOf(dish.food_type)}</span>
                      {dish.spice_level && dish.spice_level !== 'None' && (
                        <>
                          <span>·</span>
                          <span>Cay: {labelOf(dish.spice_level)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-brand shrink-0">
                    ${dish.selling_price.toFixed(2)}
                  </div>
                </div>

                {/* Key Numeric Specs */}
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-2 font-mono">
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
                    {dish.prep_time_min}p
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

                {/* Ingredients & Allergens */}
                <p className="mt-2.5 text-xs text-ink-2 leading-relaxed">
                  <span className="font-semibold text-ink">Nguyên liệu: </span>
                  {dish.ingredients}
                </p>
                {dish.allergens && dish.allergens !== 'None' && (
                  <p className="mt-1 text-xs text-danger flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3 shrink-0" />
                    <span>Chất gây dị ứng: {labelList(dish.allergens)}</span>
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
    </Dialog>
  );
}
