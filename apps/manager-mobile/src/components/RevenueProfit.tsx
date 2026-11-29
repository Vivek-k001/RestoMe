import React from 'react';
import { useRestoClientStore } from '@shared/createRestoClientStore';

export default function RevenueProfit() {
  const { snapshot } = useRestoClientStore();
  const orders = snapshot?.orders ?? [];
  const leftovers = snapshot?.leftovers ?? [];
  const cur = snapshot?.venue.currencySymbol || '$';

  const paidOrders = orders.filter((o) => o.payment?.status === 'paid');
  const openOrders = orders.filter((o) => !o.payment || o.payment.status !== 'paid');

  const settledRevenue = paidOrders.reduce((s, o) => s + o.total, 0);
  const openTableValue = openOrders.reduce((s, o) => s + o.total, 0);
  const estFoodCost = paidOrders.reduce((s, o) => s + o.subtotal * 0.32, 0);
  const wasteLoss = leftovers.reduce((s, l) => s + l.estimatedLoss, 0);
  const netProfit = settledRevenue - estFoodCost - wasteLoss;
  const marginPct = settledRevenue > 0 ? (netProfit / settledRevenue) * 100 : 0;
  const avgTicket = paidOrders.length > 0 ? settledRevenue / paidOrders.length : 0;

  const byMethod = paidOrders.reduce<Record<string, number>>((acc, o) => {
    const m = o.payment?.method || 'cash';
    acc[m] = (acc[m] || 0) + o.total;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Settled Sales</p>
          <p className="text-xl font-bold text-[#34C759] mt-1">{cur}{settledRevenue.toFixed(2)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{paidOrders.length} bill(s) paid</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Est. Net Profit</p>
          <p className="text-xl font-bold text-[#007AFF] mt-1">{cur}{netProfit.toFixed(2)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Margin: {marginPct.toFixed(1)}%</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Open Tables Value</p>
          <p className="text-xl font-bold text-[#FF9500] mt-1">{cur}{openTableValue.toFixed(2)}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">{openOrders.length} active table(s)</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">Avg Ticket / Waste</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{cur}{avgTicket.toFixed(2)}</p>
          <p className="text-[11px] text-[#FF5A52] mt-0.5">Waste: -{cur}{wasteLoss.toFixed(2)}</p>
        </div>
      </div>

      {/* Payment Breakdown */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Payment Channel Split
        </h3>
        {Object.keys(byMethod).length === 0 ? (
          <p className="text-xs text-slate-400">No settled payments yet. Settle a bill in Biller Desktop to see live totals.</p>
        ) : (
          <div className="space-y-2">
            {Object.entries(byMethod).map(([method, amt]) => (
              <div key={method} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
                <span className="font-semibold text-slate-700 uppercase">{method.replace('_', ' ')}</span>
                <span className="font-bold text-slate-900">{cur}{amt.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Open Tables Overview */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
          Live Dining Floor Sales ({openOrders.length})
        </h3>
        <div className="space-y-2">
          {openOrders.map((o) => (
            <div key={o.id} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0">
              <div>
                <p className="font-bold text-slate-800">{o.tableNumber} · {o.guestName || 'Guest'}</p>
                <p className="text-[11px] text-slate-400">Waiter: {o.waiterName} · {o.items.length} items</p>
              </div>
              <span className="font-bold text-[#007AFF]">{cur}{o.total.toFixed(2)}</span>
            </div>
          ))}
          {openOrders.length === 0 && <p className="text-xs text-slate-400">No open orders.</p>}
        </div>
      </div>
    </div>
  );
}
