import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Play, Utensils } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { playUrgentAlert } from '@shared/sound';
import type { KitchenStation, Order, OrderItem } from '@shared/types';
import clsx from 'clsx';

const STATIONS: (KitchenStation | 'All')[] = ['All', 'Grill', 'Saute', 'Fry', 'Bar', 'Pastry'];

const STATION_PILL: Record<KitchenStation, { bg: string; text: string }> = {
  Grill:  { bg: '#FF5A52', text: '#FFFFFF' },
  Saute:  { bg: '#FF9500', text: '#12110F' },
  Fry:    { bg: '#FFCC00', text: '#12110F' },
  Bar:    { bg: '#30B0C7', text: '#12110F' },
  Pastry: { bg: '#AF52DE', text: '#FFFFFF' },
};

function elapsedMins(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export default function TicketBoard() {
  const { snapshot, updateItemStatus } = useRestoClientStore();
  const [stationFilter, setStationFilter] = useState<KitchenStation | 'All'>('All');
  const [, setTick] = useState(0);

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
      {/* Color-Coded Station Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {STATIONS.map((st) => {
          const active = stationFilter === st;
          const chipColor = st !== 'All' ? STATION_PILL[st] : null;
          return (
            <button
              key={st}
              onClick={() => setStationFilter(st)}
              className="h-9 px-4 rounded-lg text-xs font-bold border flex items-center gap-2 transition-colors duration-150"
              style={
                active
                  ? {
                      backgroundColor: chipColor ? chipColor.bg : '#EFE9DE',
                      color: chipColor ? chipColor.text : '#12110F',
                      borderColor: 'transparent',
                    }
                  : {
                      backgroundColor: '#1C1A18',
                      color: '#EFE9DE',
                      borderColor: 'rgba(239,233,222,0.10)',
                    }
              }
            >
              {chipColor && !active && (
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: chipColor.bg }} />
              )}
              <span>{st === 'All' ? 'All stations' : st}</span>
            </button>
          );
        })}
      </div>

      {openOrders.length === 0 ? (
        <div className="bg-[#1C1A18] border border-[#EFE9DE]/10 rounded-xl p-12 text-center">
          <p className="text-lg font-bold text-[#EFE9DE]">Kitchen pass is clear</p>
          <p className="text-sm text-[#AAA398] mt-1">New tickets from waiter tablets appear here automatically</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {openOrders.map((order) => {
            const mins = elapsedMins(order.createdAt);
            // Distinct flat solid header color by urgency (visible across the kitchen)
            const headerTheme =
              mins >= 15
                ? { bg: '#FF5A52', text: '#FFFFFF', sub: 'rgba(255,255,255,0.85)', label: 'DELAYED' }
                : mins >= 10
                  ? { bg: '#FFCC00', text: '#12110F', sub: 'rgba(18,17,15,0.75)', label: 'HURRY' }
                  : { bg: '#34C759', text: '#0B2412', sub: 'rgba(11,36,18,0.75)', label: 'ON TIME' };

            const visibleItems = stationFilter === 'All'
              ? order.items
              : order.items.filter((i) => i.station === stationFilter);

            return (
              <div
                key={order.id}
                className="bg-[#1C1A18] border border-[#EFE9DE]/12 rounded-xl overflow-hidden flex flex-col"
              >
                {/* Bold Solid Color-Coded Ticket Header */}
                <div
                  className="px-4 py-3 flex items-center justify-between"
                  style={{ backgroundColor: headerTheme.bg, color: headerTheme.text }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-3xl leading-none">{order.tableNumber}</h3>
                      {order.guestTier === 'VIP Gold' && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#AF52DE] text-white">
                          VIP
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold mt-1" style={{ color: headerTheme.sub }}>
                      {order.waiterName.split(' ')[0]} · {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-display text-4xl leading-none tabular">{mins}M</span>
                    <p className="text-[10px] font-bold tracking-wider">{headerTheme.label}</p>
                  </div>
                </div>

                {/* Allergy Alert Bar */}
                {order.allergyWarnings.length > 0 && (
                  <div className="px-4 py-2 bg-[#FF5A52] text-white border-t border-black/15 flex items-center gap-2 text-xs font-bold">
                    <AlertTriangle size={16} strokeWidth={2} />
                    <span>ALLERGY: {order.allergyWarnings.join(', ')}</span>
                  </div>
                )}

                {/* Dish Rows */}
                <div className="p-3 space-y-2.5 flex-1">
                  {visibleItems.map((item) => {
                    const stPill = STATION_PILL[item.station] || { bg: '#007AFF', text: '#FFFFFF' };
                    const isCooking = item.status === 'cooking';
                    const isReady = item.status === 'ready';
                    const isServed = item.status === 'served';

                    return (
                      <div
                        key={item.id}
                        className={clsx(
                          'p-3 rounded-lg border flex items-start justify-between gap-3 transition-colors duration-150',
                          isCooking
                            ? 'bg-[#FF9500]/12 border-[#FF9500]/50 border-l-4 border-l-[#FF9500]'
                            : isReady
                              ? 'bg-[#34C759]/12 border-[#34C759]/50 border-l-4 border-l-[#34C759]'
                              : isServed
                                ? 'bg-[#161513] border-[#EFE9DE]/[0.05] opacity-50'
                                : 'bg-[#262421] border-[#EFE9DE]/10'
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-2xl leading-none text-white tabular">
                              {item.qty}X
                            </span>
                            <span className={clsx('text-[15px] font-bold truncate', isServed ? 'line-through text-[#8A847A]' : 'text-white')}>
                              {item.name}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {/* Color-Coded Station Tag */}
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded"
                              style={{ backgroundColor: stPill.bg, color: stPill.text }}
                            >
                              {item.station}
                            </span>

                            {/* Chef Name */}
                            <span className="text-xs font-semibold text-[#EFE9DE]">
                              {item.assignedChefName || item.station}
                            </span>

                            {/* Status text */}
                            <span
                              className="text-xs font-bold"
                              style={{
                                color: isReady ? '#34C759' : isCooking ? '#FF9500' : '#AAA398',
                              }}
                            >
                              · {isReady ? 'Ready' : isCooking ? 'Cooking' : isServed ? 'Served' : 'Pending'}
                            </span>
                          </div>

                          {item.notes && (
                            <p className="text-xs font-semibold text-[#FFCC00] mt-1.5 bg-[#FFCC00]/10 px-2 py-1 rounded">
                              {item.notes}
                            </p>
                          )}
                        </div>

                        {!isServed && (
                          <button
                            onClick={() => advanceItem(order, item)}
                            className="shrink-0 h-9 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors duration-150"
                            style={
                              item.status === 'pending'
                                ? { backgroundColor: '#007AFF', color: '#FFFFFF' }
                                : item.status === 'cooking'
                                  ? { backgroundColor: '#34C759', color: '#0B2412' }
                                  : { backgroundColor: '#30B0C7', color: '#12110F' }
                            }
                          >
                            {item.status === 'pending' ? (
                              <><Play size={13} strokeWidth={2} /> Start</>
                            ) : item.status === 'cooking' ? (
                              <><Check size={14} strokeWidth={2} /> Ready</>
                            ) : (
                              <><Utensils size={13} strokeWidth={2} /> Served</>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {order.items.some((i) => i.status === 'pending' || i.status === 'cooking') && (
                  <div className="p-3 border-t border-[#EFE9DE]/10">
                    <button
                      onClick={() => markAllReady(order)}
                      className="w-full h-9 rounded-lg bg-[#34C759] text-[#0B2412] text-xs font-bold hover:bg-[#2DB04C] transition-colors duration-150"
                    >
                      Mark all dishes ready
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
