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
      `Supplier Order — ${venue?.restaurantName || 'RestoMe'}`,
      `Date: ${new Date().toLocaleDateString()}`,
      `----------------------------------------`,
      ...lowItems.map((i) => {
        const needed = +(Math.max(1, i.minReorderPoint * 2 - i.currentStock)).toFixed(1);
        return `- ${i.name}: ${needed} ${i.unit} (${cur}${(needed * i.costPerUnit).toFixed(2)})`;
      }),
      `----------------------------------------`,
      `Estimated total: ${cur}${totalEstCost.toFixed(2)}`,
      leftovers.length > 0 ? `\nLeftover log entries today: ${leftovers.length}` : '',
    ].join('\n');
  }

  function copyText() {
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
          <h2 className="text-base font-medium text-[#1F1B16]">Tomorrow's delivery</h2>
          <p className="text-xs text-[#7B7266]">Compiled from low kitchen stock</p>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={copyText}
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg border border-[#1F1B16]/12 bg-white text-xs font-medium text-[#1F1B16]"
          >
            {copied ? <Check size={14} strokeWidth={1.5} className="text-[#16A34A]" /> : <Copy size={14} strokeWidth={1.5} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            onClick={downloadTxt}
            className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium"
          >
            <Download size={14} strokeWidth={1.5} />
            <span>Export</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#1F1B16]/[0.08] rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08] flex items-center justify-between text-xs">
          <span className="font-medium text-[#5E554A]">{lowItems.length} items to order</span>
          <span className="font-mono tabular font-medium text-[#1F1B16]">Est. {cur}{totalEstCost.toFixed(2)}</span>
        </div>

        {lowItems.length === 0 ? (
          <p className="p-4 text-xs text-[#7B7266]">No deliveries needed tomorrow</p>
        ) : (
          <div className="divide-y divide-[#1F1B16]/[0.06]">
            {lowItems.map((item) => {
              const needed = +(Math.max(1, item.minReorderPoint * 2 - item.currentStock)).toFixed(1);
              return (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#1F1B16]">{item.name}</p>
                    <p className="text-xs text-[#7B7266] font-mono tabular">
                      {item.currentStock} {item.unit} left (min {item.minReorderPoint})
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono tabular font-medium text-[#FF5A52]">
                      Order {needed} {item.unit}
                    </p>
                    <p className="text-xs font-mono tabular text-[#7B7266]">
                      {cur}{(needed * item.costPerUnit).toFixed(2)}
                    </p>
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
