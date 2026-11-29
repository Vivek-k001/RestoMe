import React from 'react';
import { Ban, Check } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { KitchenStation, MenuCategory } from '@shared/types';

const CATEGORIES: MenuCategory[] = ['Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'];
const STATION_DOT: Record<KitchenStation, string> = {
  Grill: '#FF5A52', Saute: '#FF9500', Fry: '#FFCC00', Bar: '#30B0C7', Pastry: '#AF52DE',
};

export default function Stock86Panel() {
  const { snapshot, toggle86Item } = useRestoClientStore();
  const menuItems = snapshot?.menuItems ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#EFE9DE]">Out-of-stock menu switch</h2>
        <p className="text-xs text-[#AAA398] mt-0.5">
          Tap any dish to mark sold out across all waiter tablets
        </p>
      </div>

      {CATEGORIES.map((cat) => {
        const items = menuItems.filter((m) => m.category === cat);
        if (!items.length) return null;
        return (
          <div key={cat}>
            <h3 className="text-sm font-bold text-[#EFE9DE] mb-3">{cat}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggle86Item(item.id)}
                  className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors duration-150 ${
                    item.isAvailable
                      ? 'bg-[#1C1A18] border-[#EFE9DE]/12 hover:border-[#34C759]'
                      : 'bg-[#FF5A52]/20 border-[#FF5A52]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${item.isAvailable ? 'text-white' : 'text-[#FF5A52] line-through'}`}>
                      {item.name}
                    </p>
                    <p className="text-xs font-semibold mt-1 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATION_DOT[item.station] }} />
                      <span className={item.isAvailable ? 'text-[#34C759]' : 'text-[#FF5A52]'}>
                        {item.station} · {item.isAvailable ? 'Available' : 'Sold out'}
                      </span>
                    </p>
                  </div>
                  {item.isAvailable ? (
                    <span className="w-8 h-8 rounded-lg bg-[#34C759]/20 text-[#34C759] flex items-center justify-center shrink-0">
                      <Check size={16} strokeWidth={2} />
                    </span>
                  ) : (
                    <span className="w-8 h-8 rounded-lg bg-[#FF5A52] text-white flex items-center justify-center shrink-0">
                      <Ban size={16} strokeWidth={2} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
