import React from 'react';
import { Ban, CheckCircle2 } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { MenuCategory } from '@shared/types';

const CATEGORIES: MenuCategory[] = ['Starters', 'Mains', 'Grill', 'Drinks', 'Desserts'];

export default function Stock86Panel() {
  const { snapshot, toggle86Item } = useRestoClientStore();
  const menuItems = snapshot?.menuItems ?? [];

  return (
    <div className="space-y-6">
      <div className="bg-[#1E293B] border border-slate-700 rounded-xl p-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">Out-of-Stock Menu Switch</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tap any dish to toggle Sold Out. Waiter Tablets lock the dish instantly in real time.
          </p>
        </div>
      </div>

      {CATEGORIES.map((cat) => {
        const items = menuItems.filter((m) => m.category === cat);
        if (!items.length) return null;
        return (
          <div key={cat}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">{cat}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggle86Item(item.id)}
                  className={`p-3.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    item.isAvailable
                      ? 'bg-[#1E293B] border-slate-700 hover:border-slate-500'
                      : 'bg-[#FF5A52]/15 border-[#FF5A52]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${item.isAvailable ? 'text-slate-100' : 'text-[#FF5A52] line-through'}`}>
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {item.station} · {item.isAvailable ? 'Available' : 'SOLD OUT'}
                    </p>
                  </div>
                  {item.isAvailable ? (
                    <CheckCircle2 size={18} className="text-[#34C759] shrink-0" />
                  ) : (
                    <Ban size={18} className="text-[#FF5A52] shrink-0" />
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
