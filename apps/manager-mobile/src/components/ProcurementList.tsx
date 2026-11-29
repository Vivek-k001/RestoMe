import React, { useState } from 'react';
import { Download, Copy, Check } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';

export default function ProcurementList() {
  const { snapshot } = useRestoClientStore();
  const [copied, setCopied] = useState(false);

  const inventory = snapshot?.inventory ?? [];
  const leftovers = snapshot?.leftovers ?? [];
  const venue = snapshot?.venue;
  const cur = venue?.currencySymbol || '$';

  const lowItems = inventory.filter((i) => i.currentStock <= i.minReorderPoint);
  const totalEstCost = lowItems.reduce((sum, item) => {
    const needed = Math.max(1, item.minReorderPoint * 2 - item.currentStock);
    return sum + needed * item.costPerUnit;
  }, 0);

  function buildSupplierText() {
    return [
      `SUPPLIER DELIVERY ORDER — ${venue?.restaurantName || 'RestoMe'}`,
      `Date: ${new Date().toLocaleDateString()}`,
      `----------------------------------------`,
      ...lowItems.map((i) => {
        const needed = +(Math.max(1, i.minReorderPoint * 2 - i.currentStock)).toFixed(1);
        return `• ${i.name}: ${needed} ${i.unit} (Est: ${cur}${(needed * i.costPerUnit).toFixed(2)})`;
      }),
      `----------------------------------------`,
      `Total Est. Delivery Cost: ${cur}${totalEstCost.toFixed(2)}`,
      leftovers.length > 0 ? `\nKitchen Waste Note: ${leftovers.length} leftover entry(s) logged today.` : '',
    ].join('\n');
  }

  function copyWhatsApp() {
    navigator.clipboard.writeText(buildSupplierText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadTxt() {
    const blob = new Blob([buildSupplierText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `delivery-order-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Next-Day Delivery Needed</h2>
          <p className="text-xs text-slate-500">Auto-calculated from kitchen stock & leftovers</p>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={copyWhatsApp}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            {copied ? <Check size={12} className="text-[#34C759]" /> : <Copy size={12} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={downloadTxt}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#007AFF] text-white text-xs font-semibold"
          >
            <Download size={12} /> Export
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 bg-[#FF5A52]/10 border-b border-[#FF5A52]/20 flex items-center justify-between">
          <span className="text-xs font-bold text-[#FF5A52]">Delivery Requisition ({lowItems.length} items)</span>
          <span className="text-xs font-bold text-slate-800">Est: {cur}{totalEstCost.toFixed(2)}</span>
        </div>

        {lowItems.length === 0 ? (
          <p className="p-4 text-xs text-slate-400">No items require delivery tomorrow.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {lowItems.map((item) => {
              const needed = +(Math.max(1, item.minReorderPoint * 2 - item.currentStock)).toFixed(1);
              return (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{item.name}</p>
                    <p className="text-[11px] text-slate-400">
                      On hand: {item.currentStock} {item.unit} (Min: {item.minReorderPoint})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#FF5A52]">Order {needed} {item.unit}</p>
                    <p className="text-[11px] text-slate-400">~{cur}{(needed * item.costPerUnit).toFixed(2)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
