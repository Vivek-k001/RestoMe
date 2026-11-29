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
          <h2 className="text-sm font-bold text-slate-900">Kitchen Stock Monitor</h2>
          <p className="text-xs text-slate-500">
            {lowCount > 0 ? (
              <span className="text-[#FF5A52] font-semibold">{lowCount} ingredient(s) need delivery!</span>
            ) : (
              'All ingredients stocked'
            )}
          </p>
        </div>
        <button
          onClick={() => setAdding(!adding)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#007AFF] text-white text-xs font-semibold"
        >
          <Plus size={13} /> Add Stock
        </button>
      </div>

      {adding && (
        <form onSubmit={addItem} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ingredient name (e.g. Basmati Rice)"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="Unit (kg)"
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
            />
            <input
              type="number"
              value={form.currentStock}
              onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })}
              placeholder="Qty"
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
            />
            <input
              type="number"
              value={form.minReorderPoint}
              onChange={(e) => setForm({ ...form, minReorderPoint: Number(e.target.value) })}
              placeholder="Min"
              className="border border-slate-200 rounded-lg px-2 py-1.5 text-xs"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-lg bg-[#34C759] text-white text-xs font-bold">
            Save Ingredient
          </button>
        </form>
      )}

      {/* Ingredient Cards */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
        {inventory.map((item) => {
          const isLow = item.currentStock <= item.minReorderPoint;
          const pct = Math.min(100, (item.currentStock / Math.max(1, item.minReorderPoint * 2)) * 100);
          return (
            <div key={item.id} className="p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  {isLow && <AlertTriangle size={13} className="text-[#FF5A52]" />}
                  <span className="text-sm font-semibold text-slate-800">{item.name}</span>
                </div>
                <span className={`text-xs font-bold ${isLow ? 'text-[#FF5A52]' : 'text-slate-700'}`}>
                  {item.currentStock} {item.unit}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mb-2">
                <div
                  className={`h-1.5 rounded-full ${isLow ? 'bg-[#FF5A52]' : 'bg-[#34C759]'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Min threshold: {item.minReorderPoint} {item.unit}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => adjustInventory(item.id, 1)}
                    className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold hover:bg-slate-200"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => adjustInventory(item.id, 5)}
                    className="px-2 py-0.5 rounded bg-[#34C759]/15 text-[#238A3D] font-semibold"
                  >
                    +5 Restock
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Leftovers Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Kitchen Leftovers Logged Today ({leftovers.length})
        </h3>
        {leftovers.length === 0 ? (
          <p className="text-xs text-slate-400">No leftovers logged yet.</p>
        ) : (
          <div className="space-y-2">
            {leftovers.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                <div>
                  <p className="font-semibold text-slate-800">{l.name}</p>
                  <p className="text-[11px] text-slate-400">{l.quantity} {l.unit} · {l.reason}</p>
                </div>
                <span className="font-bold text-[#FF9500]">-{cur}{l.estimatedLoss.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
