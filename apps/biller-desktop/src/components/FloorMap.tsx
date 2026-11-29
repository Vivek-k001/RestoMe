import React, { useState } from 'react';
import { Users, Merge, Scissors, Phone, ArrowRightLeft, Receipt, UserPlus, Sparkles, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable, TableZone } from '@shared/types';
import clsx from 'clsx';

const STATUS_STYLE = {
  available:    { label: 'Available',    bg: 'bg-white',          border: 'border-[#34C759]', dot: 'bg-[#34C759]', badge: 'bg-[#34C759]/10 text-[#238A3D]' },
  occupied:     { label: 'Occupied',     bg: 'bg-[#007AFF]/5',  border: 'border-[#007AFF]', dot: 'bg-[#007AFF]', badge: 'bg-[#007AFF]/10 text-[#007AFF]' },
  billed:       { label: 'Waiting to Pay', bg: 'bg-[#FFCC00]/10', border: 'border-[#FFCC00]', dot: 'bg-[#FFCC00]', badge: 'bg-[#FFCC00]/20 text-[#8F6F00]' },
  awaiting_bus: { label: 'Needs Cleaning', bg: 'bg-[#FF5A52]/5',  border: 'border-[#FF5A52]', dot: 'bg-[#FF5A52]', badge: 'bg-[#FF5A52]/10 text-[#FF5A52]' },
  reserved:     { label: 'Reserved',     bg: 'bg-[#AF52DE]/5',  border: 'border-[#AF52DE]', dot: 'bg-[#AF52DE]', badge: 'bg-[#AF52DE]/10 text-[#AF52DE]' },
};

function elapsedMins(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

function minsUntilReservation(res?: RestaurantTable['reservation']): number | null {
  if (!res?.time || !res?.date) return null;
  const dt = new Date(`${res.date}T${res.time}:00`);
  if (isNaN(dt.getTime())) return null;
  return Math.floor((dt.getTime() - Date.now()) / 60000);
}

interface Props {
  onReserve: (t: RestaurantTable) => void;
  onSeatWalkIn: (t: RestaurantTable) => void;
  onOpenBill: (orderId: string) => void;
}

export default function FloorMap({ onReserve, onSeatWalkIn, onOpenBill }: Props) {
  const { snapshot, mergeTables, splitTable, seatTable, cleanTable, transferTable } = useRestoClientStore();
  const [activeZone, setActiveZone] = useState<TableZone | 'All'>('All');
  const [mergeMode, setMergeMode] = useState(false);
  const [mergeSelection, setMergeSelection] = useState<string[]>([]);
  const [transferFromId, setTransferFromId] = useState<string | null>(null);

  const tables = snapshot?.tables ?? [];
  const orders = snapshot?.orders ?? [];
  const zones = (snapshot?.venue.zones ?? ['Main Dining', 'Outdoor Patio', 'VIP Lounge', 'Hotel Rooms']) as TableZone[];
  const currency = snapshot?.venue.currencySymbol || '$';

  // Hide child merged tables from direct grid
  const visibleTables = tables.filter((t) => !tables.some((p) => p.mergedWith?.includes(t.id)));
  const filteredTables = activeZone === 'All' ? visibleTables : visibleTables.filter((t) => t.zone === activeZone);

  function toggleMerge(id: string) {
    setMergeSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function confirmMerge() {
    if (mergeSelection.length < 2) return;
    await mergeTables(mergeSelection);
    setMergeSelection([]);
    setMergeMode(false);
  }

  async function handleCardClick(tbl: RestaurantTable) {
    if (mergeMode) {
      if (tbl.status === 'available' || tbl.isMergeParent) toggleMerge(tbl.id);
      return;
    }
    if (transferFromId) {
      if (tbl.status === 'available') {
        await transferTable(transferFromId, tbl.id);
        setTransferFromId(null);
      }
    }
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...zones] as const).map((z) => (
            <button
              key={z}
              onClick={() => setActiveZone(z)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                activeZone === z
                  ? 'bg-[#007AFF] text-white border-[#007AFF]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {transferFromId && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#30B0C7]/10 border border-[#30B0C7] text-xs font-semibold text-[#17788B]">
              <span>Select an Available destination table...</span>
              <button onClick={() => setTransferFromId(null)} className="underline">Cancel</button>
            </div>
          )}

          <button
            onClick={() => {
              setMergeMode(!mergeMode);
              setMergeSelection([]);
              setTransferFromId(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              mergeMode
                ? 'bg-[#FF9500] text-white border-[#FF9500]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Merge size={14} /> {mergeMode ? 'Cancel Merge' : 'Merge Tables'}
          </button>

          {mergeMode && mergeSelection.length >= 2 && (
            <button
              onClick={confirmMerge}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#34C759] text-white hover:bg-[#2DB04C]"
            >
              Confirm Merge ({mergeSelection.length} tables)
            </button>
          )}
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-5 px-3 py-2 bg-white border border-slate-200 rounded-lg">
        {Object.entries(STATUS_STYLE).map(([key, st]) => {
          const count = visibleTables.filter((t) => t.status === key).length;
          return (
            <div key={key} className="flex items-center gap-1.5 text-xs text-slate-600">
              <span className={`w-2.5 h-2.5 rounded-full ${st.dot}`} />
              <span className="font-medium">{st.label}</span>
              <span className="text-slate-400">({count})</span>
            </div>
          );
        })}
      </div>

      {/* Zone Grids */}
      {zones
        .filter((z) => activeZone === 'All' || z === activeZone)
        .map((zone) => {
          const list = filteredTables.filter((t) => t.zone === zone);
          if (!list.length) return null;
          return (
            <div key={zone} className="mb-7">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">{zone}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {list.map((tbl) => {
                  const st = STATUS_STYLE[tbl.status];
                  const activeOrder = orders.find((o) => o.tableId === tbl.id && o.payment?.status !== 'paid');
                  const mins = elapsedMins(tbl.seatedAt);
                  const resMins = minsUntilReservation(tbl.reservation);
                  const isMergeSelected = mergeSelection.includes(tbl.id);
                  const isTransferTarget = Boolean(transferFromId && tbl.status === 'available');

                  return (
                    <div
                      key={tbl.id}
                      onClick={() => handleCardClick(tbl)}
                      className={clsx(
                        'rounded-xl border p-3.5 flex flex-col justify-between transition-colors',
                        st.bg,
                        st.border,
                        (mergeMode || isTransferTarget) && 'cursor-pointer',
                        isMergeSelected && 'ring-2 ring-[#FF9500] ring-offset-1',
                        isTransferTarget && 'ring-2 ring-[#30B0C7] ring-offset-1'
                      )}
                    >
                      <div>
                        {/* Header row */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-slate-900">{tbl.number}</h3>
                            <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Users size={11} /> {tbl.capacity} seats
                              {tbl.assignedWaiterName && ` · ${tbl.assignedWaiterName.split(' ')[0]}`}
                            </p>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${st.badge}`}>
                            {st.label}
                          </span>
                        </div>

                        {/* Guest & CRM Info */}
                        {tbl.guestName && (
                          <div className="mt-2.5 pt-2 border-t border-slate-200/70">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-semibold text-slate-800 truncate">{tbl.guestName}</span>
                              {tbl.guestTier === 'VIP Gold' && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#AF52DE]/15 text-[#AF52DE]">
                                  VIP
                                </span>
                              )}
                            </div>
                            {tbl.guestAllergies && tbl.guestAllergies.length > 0 && (
                              <p className="text-[11px] font-semibold text-[#FF5A52] flex items-center gap-1 mt-1">
                                <AlertTriangle size={11} /> Allergy: {tbl.guestAllergies.join(', ')}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Reservation Details */}
                        {tbl.status === 'reserved' && tbl.reservation && (
                          <div className="mt-2.5 pt-2 border-t border-[#AF52DE]/20 space-y-1">
                            <p className="text-xs font-bold text-[#AF52DE] truncate">
                              {tbl.reservation.guestName} ({tbl.reservation.partySize} guests)
                            </p>
                            <p className="text-[11px] text-slate-600">
                              Time: {tbl.reservation.time}
                              {resMins !== null && resMins <= 45 && resMins >= -15 && (
                                <span className="ml-1.5 text-[#FF9500] font-semibold">
                                  ({resMins > 0 ? `in ${resMins}m` : 'Now / Hold'})
                                </span>
                              )}
                              {resMins !== null && resMins < -15 && (
                                <span className="ml-1.5 text-[#FF5A52] font-bold">(Guest Late)</span>
                              )}
                            </p>
                            {tbl.reservation.notes && (
                              <p className="text-[11px] text-slate-500 italic line-clamp-2">
                                "{tbl.reservation.notes}"
                              </p>
                            )}
                          </div>
                        )}

                        {/* Running Order Total & Timer */}
                        {(tbl.status === 'occupied' || tbl.status === 'billed') && (
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-slate-500">{mins}m seated</span>
                            {activeOrder && (
                              <span className="font-bold text-slate-900">
                                {currency}{activeOrder.total.toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}

                        {tbl.comments && tbl.status !== 'reserved' && (
                          <p className="mt-1.5 text-[11px] text-slate-500 italic line-clamp-1">
                            Note: {tbl.comments}
                          </p>
                        )}
                      </div>

                      {/* Footer Action Buttons */}
                      {!mergeMode && !transferFromId && (
                        <div className="mt-3 pt-2 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                          {tbl.status === 'available' && (
                            <>
                              <button
                                onClick={(e) => { e.stopPropagation(); onSeatWalkIn(tbl); }}
                                className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-[#007AFF] text-white text-xs font-semibold hover:bg-[#0066DD]"
                              >
                                <UserPlus size={12} /> Seat
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); onReserve(tbl); }}
                                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-200 bg-white text-slate-600 text-xs font-medium hover:border-[#AF52DE] hover:text-[#AF52DE]"
                              >
                                <Phone size={12} /> Book
                              </button>
                            </>
                          )}

                          {tbl.status === 'reserved' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                seatTable(tbl.id, {
                                  guestId: tbl.reservation?.guestId,
                                  guestName: tbl.reservation?.guestName,
                                  comments: tbl.reservation?.notes,
                                });
                              }}
                              className="w-full py-1.5 px-2 rounded bg-[#007AFF] text-white text-xs font-semibold hover:bg-[#0066DD]"
                            >
                              Seat Reserved Party
                            </button>
                          )}

                          {(tbl.status === 'occupied' || tbl.status === 'billed') && (
                            <>
                              {activeOrder && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onOpenBill(activeOrder.id); }}
                                  className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                                >
                                  <Receipt size={12} /> Bill
                                </button>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); setTransferFromId(tbl.id); }}
                                className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-200 bg-white text-slate-600 text-xs font-medium hover:border-[#30B0C7]"
                                title="Transfer Table"
                              >
                                <ArrowRightLeft size={12} />
                              </button>
                            </>
                          )}

                          {tbl.status === 'awaiting_bus' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); cleanTable(tbl.id); }}
                              className="w-full flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-[#34C759] text-white text-xs font-semibold hover:bg-[#2DB04C]"
                            >
                              <Sparkles size={12} /> Cleaned — Make Free
                            </button>
                          )}

                          {tbl.isMergeParent && (
                            <button
                              onClick={(e) => { e.stopPropagation(); splitTable(tbl.id); }}
                              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-[#FF9500] text-[#FF9500] text-xs font-medium hover:bg-[#FF9500]/10"
                              title="Split merged tables"
                            >
                              <Scissors size={12} /> Split
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
    </div>
  );
}
