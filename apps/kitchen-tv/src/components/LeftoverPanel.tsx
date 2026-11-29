import React, { useState } from 'react';
import { Plus, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { LeftoverEntry } from '@shared/types';

const REASONS: LeftoverEntry['reason'][] = ['Over-prepared', 'Spoiled', 'Burnt', 'Expired'];

export default function LeftoverPanel() {
  const { snapshot, addLeftover, adjustInventory } = useRestoClientStore();
  const leftovers = snapshot?.leftovers ?? [];
  const inventory = snapshot?.inventory ?? [];
  const cur = snapshot?.venue.currencySymbol || '$';

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('portion(s)');
  const [reason, setReason] = useState<LeftoverEntry['reason']>('Over-prepared');
  const [estimatedLoss, setEstimatedLoss] = useState(10);

  async function submitLeftover(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await addLeftover({
      name: name.trim(),
      quantity,
      unit,
      reason,
      estimatedLoss,
      loggedBy: 'Kitchen Crew',
    });
    setName('');
    setQuantity(1);
    setEstimatedLoss(10);
  }

  const totalLoss = leftovers.reduce((s, l) => s + l.estimatedLoss, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Left: Leftover & Waste Log */}
      <div className="bg-[#1E293B] border border-slate-700 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">End-of-Shift Leftover & Waste Log</h2>
            <p className="text-xs text-slate-400">
              Syncs directly to Manager Procurement List · Today's Loss:{' '}
              <span className="text-[#FF9500] font-bold">{cur}{totalLoss.toFixed(2)}</span>
            </p>
          </div>
        </div>

        <form onSubmit={submitLeftover} className="bg-[#0F172A] border border-slate-700 rounded-lg p-4 grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-400 mb-1">Dish or Ingredient Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#1E293B] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#007AFF]"
              placeholder="e.g. Butter Chicken Batch / Tomatoes"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Quantity</label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full bg-[#1E293B] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Unit</label>
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full bg-[#1E293B] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as LeftoverEntry['reason'])}
              className="w-full bg-[#1E293B] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
            >
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Est. Value Loss ({cur})</label>
            <input
              type="number"
              min={0}
              value={estimatedLoss}
              onChange={(e) => setEstimatedLoss(Number(e.target.value))}
              className="w-full bg-[#1E293B] border border-slate-600 rounded-lg px-3 py-2 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#FF9500] text-white text-sm font-bold hover:bg-[#E08500]"
          >
            <Plus size={15} /> Log Leftover / Waste
          </button>
        </form>

        <div className="space-y-2 max-h-72 overflow-auto">
          {leftovers.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between bg-[#0F172A] border border-slate-700 rounded-lg px-3.5 py-2.5"
            >
              <div>
                <p className="text-sm font-semibold text-slate-100">{l.name}</p>
                <p className="text-xs text-slate-400">
                  {l.quantity} {l.unit} · <span className="text-[#FF5A52] font-semibold">{l.reason}</span>
                </p>
              </div>
              <span className="text-sm font-bold text-[#FF9500]">-{cur}{l.estimatedLoss.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Raw Kitchen Stock */}
      <div className="bg-[#1E293B] border border-slate-700 rounded-xl p-5 flex flex-col gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Live Kitchen Raw Ingredient Stock</h2>
          <p className="text-xs text-slate-400">Auto-decrements on every order · Low stock flags Manager Phone</p>
        </div>

        <div className="space-y-2.5 overflow-auto">
          {inventory.map((item) => {
            const isLow = item.currentStock <= item.minReorderPoint;
            return (
              <div
                key={item.id}
                className={`p-3 rounded-lg border flex items-center justify-between ${
                  isLow ? 'bg-[#FF5A52]/10 border-[#FF5A52]/50' : 'bg-[#0F172A] border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    {isLow && <AlertTriangle size={13} className="text-[#FF5A52]" />}
                    <span className="text-sm font-bold text-white">{item.name}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Current: <span className={isLow ? 'text-[#FF5A52] font-bold' : 'text-[#34C759] font-bold'}>{item.currentStock} {item.unit}</span> · Min: {item.minReorderPoint} {item.unit}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => adjustInventory(item.id, -0.5)}
                    className="px-2.5 py-1 rounded bg-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-600"
                  >
                    -0.5
                  </button>
                  <button
                    onClick={() => adjustInventory(item.id, 1)}
                    className="px-2.5 py-1 rounded bg-[#34C759] text-white text-xs font-bold hover:bg-[#2DB04C]"
                  >
                    +1 {item.unit}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
