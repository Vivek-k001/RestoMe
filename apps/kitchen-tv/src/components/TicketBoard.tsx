import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Play, Utensils } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { playUrgentAlert } from '@shared/sound';
import type { KitchenStation, Order, OrderItem } from '@shared/types';
import clsx from 'clsx';

const STATIONS: (KitchenStation | 'All')[] = ['All', 'Grill', 'Saute', 'Fry', 'Bar', 'Pastry'];

function elapsedMins(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export default function TicketBoard() {
  const { snapshot, updateItemStatus } = useRestoClientStore();
  const [stationFilter, setStationFilter] = useState<KitchenStation | 'All'>('All');
  const [, setTick] = useState(0);

  // Refresh timers every 15s
  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(iv);
  }, []);

  const openOrders = (snapshot?.orders ?? []).filter((o) => {
    if (o.payment?.status === 'paid') return false;
    const hasPending = o.items.some((i) => i.status !== 'served');
    if (!hasPending) return false;
    if (stationFilter === 'All') return true;
    return o.items.some((i) => i.station === stationFilter && i.status !== 'served');
  });

  // Alert if any ticket just crossed 15 mins
  useEffect(() => {
    const hasCritical = openOrders.some((o) => elapsedMins(o.createdAt) === 15);
    if (hasCritical) playUrgentAlert();
  }, [openOrders.length]);

  async function advanceItem(order: Order, item: OrderItem) {
    const next: Record<OrderItem['status'], OrderItem['status']> = {
      pending: 'cooking',
      cooking: 'ready',
      ready: 'served',
      served: 'served',
    };
    await updateItemStatus(order.id, item.id, next[item.status]);
  }

  async function markAllReady(order: Order) {
    const targets = order.items.filter((i) => i.status === 'pending' || i.status === 'cooking');
    for (const item of targets) {
      await updateItemStatus(order.id, item.id, 'ready');
    }
  }

  return (
    <div>
      {/* Station Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        {STATIONS.map((st) => (
          <button
            key={st}
            onClick={() => setStationFilter(st)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              stationFilter === st
                ? 'bg-[#007AFF] text-white border-[#007AFF]'
                : 'bg-[#1E293B] text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            {st === 'All' ? 'All Stations' : `${st} Station`}
          </button>
        ))}
      </div>

      {openOrders.length === 0 ? (
        <div className="bg-[#1E293B] border border-slate-700 rounded-xl p-12 text-center text-slate-400">
          <p className="text-base font-semibold text-slate-200">Kitchen Queue Clear</p>
          <p className="text-xs mt-1">New tickets from Waiter Tablets will chime and appear here automatically.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {openOrders.map((order) => {
            const mins = elapsedMins(order.createdAt);
            const borderColor =
              mins >= 15 ? 'border-[#FF5A52]' : mins >= 10 ? 'border-[#FFCC00]' : 'border-[#34C759]';
            const timerColor =
              mins >= 15 ? 'text-[#FF5A52] pulse-urgent' : mins >= 10 ? 'text-[#FFCC00]' : 'text-[#34C759]';

            const visibleItems = stationFilter === 'All'
              ? order.items
              : order.items.filter((i) => i.station === stationFilter);

            return (
              <div
                key={order.id}
                className={clsx('bg-[#1E293B] border-2 rounded-xl overflow-hidden flex flex-col', borderColor)}
              >
                {/* Ticket Header */}
                <div className="px-4 py-3 bg-[#0F172A]/60 border-b border-slate-700 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">{order.tableNumber}</h3>
                      {order.guestTier === 'VIP Gold' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#AF52DE]/20 text-[#AF52DE]">
                          VIP
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      Waiter: {order.waiterName} · {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={clsx('text-2xl font-bold font-mono', timerColor)}>{mins}m</span>
                  </div>
                </div>

                {/* Auto-Allergy Shield Banner */}
                {order.allergyWarnings.length > 0 && (
                  <div className="px-4 py-2 bg-[#FF5A52] text-white flex items-center gap-2 text-xs font-bold">
                    <AlertTriangle size={14} />
                    ALLERGY ALERT: {order.allergyWarnings.join(', ').toUpperCase()}
                  </div>
                )}

                {/* Ticket Items */}
                <div className="p-3.5 space-y-2.5 flex-1">
                  {visibleItems.map((item) => {
                    const statusBadge =
                      item.status === 'pending'
                        ? 'bg-slate-700 text-slate-200'
                        : item.status === 'cooking'
                          ? 'bg-[#FF9500]/20 text-[#FF9500]'
                          : item.status === 'ready'
                            ? 'bg-[#34C759]/20 text-[#34C759]'
                            : 'bg-slate-800 text-slate-500 line-through';

                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-700/80 flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-white">{item.qty}×</span>
                            <span className={clsx('text-sm font-semibold truncate', item.status === 'served' ? 'line-through text-slate-500' : 'text-slate-100')}>
                              {item.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase ${statusBadge}`}>
                              {item.status}
                            </span>
                            <span className="text-[11px] text-[#30B0C7] font-medium">
                              {item.assignedChefName || item.station}
                            </span>
                          </div>
                          {item.notes && (
                            <p className="text-xs text-[#FFCC00] mt-1 font-medium">↳ {item.notes}</p>
                          )}
                        </div>

                        {item.status !== 'served' && (
                          <button
                            onClick={() => advanceItem(order, item)}
                            className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                              item.status === 'pending'
                                ? 'bg-[#FF9500] text-white hover:bg-[#E08500]'
                                : item.status === 'cooking'
                                  ? 'bg-[#34C759] text-white hover:bg-[#2DB04C]'
                                  : 'bg-[#30B0C7] text-white'
                            }`}
                          >
                            {item.status === 'pending' ? (
                              <><Play size={11} /> Cook</>
                            ) : item.status === 'cooking' ? (
                              <><CheckCircle2 size={11} /> Ready</>
                            ) : (
                              <><Utensils size={11} /> Served</>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Ticket Footer Action */}
                {order.items.some((i) => i.status === 'pending' || i.status === 'cooking') && (
                  <div className="px-3.5 py-2.5 border-t border-slate-700 bg-[#0F172A]/40">
                    <button
                      onClick={() => markAllReady(order)}
                      className="w-full py-1.5 rounded-lg bg-[#34C759]/15 border border-[#34C759]/50 text-[#34C759] text-xs font-bold hover:bg-[#34C759] hover:text-white transition-colors"
                    >
                      Mark All Dishes Ready
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
