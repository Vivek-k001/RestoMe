import React, { useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';

export default function KitchenStocks() {
  const { snapshot, adjustInventory, saveInventoryItem } = useRestoClientStore();
  const inventory = snapshot?.inventory ?? [];
  const leftovers = snapshot?.leftovers ?? [];
  const cur = snapshot?.venue.currencySymbol || '$';

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', unit: 'kg', currentStock: 5, minReorderPoint: 2, costPerUnit: 5 });

  const lowCount = inventory.filter((i) => i.currentStock <= i.minReorderPoint).length;

  async function addItem(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    await saveInventoryItem(form);
    setForm({ name: '', unit: 'kg', currentStock: 5, minReorderPoint: 2, costPerUnit: 5 });
    setAdding(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-medium text-[#1F1B16]">Kitchen stock</h2>
          <p className="text-xs text-[#7B7266] font-mono tabular">
            {lowCount > 0 ? `${lowCount} below minimum` : 'All stock healthy'}
          </p>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium"
        >
          <Plus size={14} strokeWidth={1.5} /> Add item
        </button>
      </div>

      {adding && (
        <form onSubmit={addItem} className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4 space-y-3">
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ingredient name"
            className="w-full h-9 border border-[#1F1B16]/12 rounded-lg px-3 text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="Unit"
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs"
            />
            <input
              type="number"
              value={form.currentStock}
              onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })}
              placeholder="Qty"
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs font-mono tabular"
            />
            <input
              type="number"
              value={form.minReorderPoint}
              onChange={(e) => setForm({ ...form, minReorderPoint: Number(e.target.value) })}
              placeholder="Min"
              className="h-9 border border-[#1F1B16]/12 rounded-lg px-2.5 text-xs font-mono tabular"
            />
          </div>
          <button type="submit" className="w-full h-9 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium">
            Save ingredient
          </button>
        </form>
      )}

      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl divide-y divide-[#1F1B16]/[0.06] overflow-hidden">
        {inventory.map((item) => {
          const isLow = item.currentStock <= item.minReorderPoint;
          const pct = Math.min(100, (item.currentStock / Math.max(1, item.minReorderPoint * 2)) * 100);
          return (
            <div key={item.id} className="p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {isLow && <AlertTriangle size={14} strokeWidth={1.5} className="text-[#FF5A52]" />}
                  <span className="text-sm font-medium text-[#1F1B16]">{item.name}</span>
                </div>
                <span className={`text-xs font-mono tabular font-medium ${isLow ? 'text-[#FF5A52]' : 'text-[#1F1B16]'}`}>
                  {item.currentStock} {item.unit}
                </span>
              </div>
              <div className="w-full bg-[#EFE9DF] rounded-full h-1.5 mb-2">
                <div
                  className="h-1.5 rounded-full"
                  style={{ width: `${pct}%`, backgroundColor: isLow ? '#FF5A52' : '#34C759' }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[#7B7266]">
                <span className="font-mono tabular">Min {item.minReorderPoint} {item.unit}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => adjustInventory(item.id, 1)}
                    className="h-7 px-2.5 rounded-md bg-[#F7F4EE] border border-[#1F1B16]/[0.08] text-[#1F1B16] font-mono text-xs"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => adjustInventory(item.id, 5)}
                    className="h-7 px-2.5 rounded-md bg-[#1F1B16] text-[#FDFBF7] font-mono text-xs"
                  >
                    +5
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl p-4">
        <div className="flex items-baseline justify-between mb-2">
          <h3 className="text-sm font-medium text-[#1F1B16]">Kitchen leftovers today</h3>
          <span className="text-xs font-mono tabular text-[#7B7266]">{leftovers.length}</span>
        </div>
        {leftovers.length === 0 ? (
          <p className="text-xs text-[#7B7266]">No leftovers logged today</p>
        ) : (
          <div className="divide-y divide-[#1F1B16]/[0.06]">
            {leftovers.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-medium text-[#1F1B16]">{l.name}</p>
                  <p className="text-[#7B7266] font-mono tabular">{l.quantity} {l.unit} · {l.reason}</p>
                </div>
                <span className="font-mono tabular text-[#FF9500]">-{cur}{l.estimatedLoss.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
