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
      loggedBy: 'Kitchen',
    });
    setName('');
    setQuantity(1);
    setEstimatedLoss(10);
  }

  const totalLoss = leftovers.reduce((s, l) => s + l.estimatedLoss, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#EFE9DE]">Shift leftovers & waste</h2>
            <p className="text-xs text-[#AAA398] mt-0.5">Syncs into tomorrow's supplier delivery order</p>
          </div>
          <span className="font-display text-2xl tabular text-[#FF9500]">
            -{cur}{totalLoss.toFixed(2)}
          </span>
        </div>

        <form onSubmit={submitLeftover} className="bg-[#262421] border border-[#EFE9DE]/10 rounded-xl p-4 grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-[#AAA398] mb-1">Dish or ingredient</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 bg-[#161513] border border-[#EFE9DE]/15 rounded-lg px-3 text-sm font-medium text-[#EFE9DE] focus:outline-none focus:border-[#007AFF]"
              placeholder="Butter chicken batch"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAA398] mb-1">Quantity</label>
            <input
              type="number"
              min={0.5}
              step={0.5}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="w-full h-9 bg-[#161513] border border-[#EFE9DE]/15 rounded-lg px-3 text-sm font-mono tabular text-[#EFE9DE]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAA398] mb-1">Unit</label>
            <input
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full h-9 bg-[#161513] border border-[#EFE9DE]/15 rounded-lg px-3 text-sm text-[#EFE9DE]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAA398] mb-1">Reason</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as LeftoverEntry['reason'])}
              className="w-full h-9 bg-[#161513] border border-[#EFE9DE]/15 rounded-lg px-3 text-sm text-[#EFE9DE]"
            >
              {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#AAA398] mb-1">Estimated loss ({cur})</label>
            <input
              type="number"
              min={0}
              value={estimatedLoss}
              onChange={(e) => setEstimatedLoss(Number(e.target.value))}
              className="w-full h-9 bg-[#161513] border border-[#EFE9DE]/15 rounded-lg px-3 text-sm font-mono tabular text-[#EFE9DE]"
            />
          </div>
          <button
            type="submit"
            className="col-span-2 h-9 flex items-center justify-center gap-2 rounded-lg bg-[#FF9500] text-[#12110F] text-sm font-bold hover:bg-[#E08500] transition-colors duration-150"
          >
            <Plus size={16} strokeWidth={2} /> Log leftover
          </button>
        </form>

        <div className="divide-y divide-[#EFE9DE]/[0.08] max-h-72 overflow-auto">
          {leftovers.map((l) => (
            <div key={l.id} className="py-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[#EFE9DE]">{l.name}</p>
                <p className="text-xs font-semibold text-[#FF5A52] font-mono tabular">
                  {l.quantity} {l.unit} · {l.reason}
                </p>
              </div>
              <span className="text-sm font-mono tabular font-bold text-[#FF9500]">-{cur}{l.estimatedLoss.toFixed(2)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-xl p-5 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#EFE9DE]">Raw ingredient stock</h2>
          <p className="text-xs text-[#AAA398] mt-0.5">Auto-deducted as kitchen orders come in</p>
        </div>

        <div className="space-y-2.5 overflow-auto">
          {inventory.map((item) => {
            const isLow = item.currentStock <= item.minReorderPoint;
            return (
              <div
                key={item.id}
                className={`p-3 rounded-lg border flex items-center justify-between ${
                  isLow ? 'bg-[#FF5A52]/12 border-[#FF5A52]/50' : 'bg-[#262421] border-[#EFE9DE]/[0.08]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {isLow && <AlertTriangle size={15} strokeWidth={2} className="text-[#FF5A52]" />}
                    <span className="text-sm font-bold text-[#EFE9DE]">{item.name}</span>
                  </div>
                  <p className="text-xs font-mono tabular mt-0.5">
                    <span className={isLow ? 'text-[#FF5A52] font-bold' : 'text-[#34C759] font-bold'}>
                      {item.currentStock} {item.unit}
                    </span>
                    <span className="text-[#AAA398]"> · min {item.minReorderPoint} {item.unit}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => adjustInventory(item.id, -0.5)}
                    className="h-8 px-2.5 rounded-lg bg-[#161513] border border-[#EFE9DE]/15 text-[#EFE9DE] text-xs font-mono font-bold"
                  >
                    -0.5
                  </button>
                  <button
                    onClick={() => adjustInventory(item.id, 1)}
                    className="h-8 px-2.5 rounded-lg bg-[#34C759] text-[#0B2412] text-xs font-mono font-bold"
                  >
                    +1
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
