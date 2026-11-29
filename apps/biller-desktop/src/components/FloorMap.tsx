import React, { useState } from 'react';
import { Users, Merge, Scissors, Phone, ArrowRightLeft, Receipt, UserPlus, Check, AlertTriangle } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable, TableZone } from '@shared/types';
import clsx from 'clsx';

const STATUS_META = {
  available:    { label: 'Available',      dot: '#34C759' },
  occupied:     { label: 'Seated',         dot: '#007AFF' },
  billed:       { label: 'Waiting to pay', dot: '#FFCC00' },
  awaiting_bus: { label: 'Needs cleaning', dot: '#FF5A52' },
  reserved:     { label: 'Reserved',       dot: '#AF52DE' },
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
    if (transferFromId && tbl.status === 'available') {
      await transferTable(transferFromId, tbl.id);
      setTransferFromId(null);
    }
  }

  return (
    <div>
      {/* Quiet Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', ...zones] as const).map((z) => (
            <button
              key={z}
              onClick={() => setActiveZone(z)}
              className={`h-9 px-3 text-sm font-medium rounded-lg border transition-colors duration-150 ${
                activeZone === z
                  ? 'bg-[#1F1B16] text-[#FDFBF7] border-[#1F1B16]'
                  : 'bg-white text-[#5E554A] border-[#1F1B16]/[0.08] hover:text-[#1F1B16]'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {transferFromId && (
            <div className="h-9 px-3 rounded-lg bg-[#EFE9DF] border border-[#1F1B16]/12 flex items-center gap-3 text-xs text-[#1F1B16]">
              <span>Select an available table to move guests</span>
              <button onClick={() => setTransferFromId(null)} className="underline font-medium">Cancel</button>
            </div>
          )}

          <button
            onClick={() => {
              setMergeMode(!mergeMode);
              setMergeSelection([]);
              setTransferFromId(null);
            }}
            className={`h-9 px-3 text-sm font-medium rounded-lg border inline-flex items-center gap-2 transition-colors duration-150 ${
              mergeMode
                ? 'bg-[#EFE9DF] text-[#1F1B16] border-[#1F1B16]/25'
                : 'bg-white text-[#5E554A] border-[#1F1B16]/[0.08] hover:text-[#1F1B16]'
            }`}
          >
            <Merge size={16} strokeWidth={1.5} />
            <span>{mergeMode ? 'Cancel merge' : 'Merge tables'}</span>
          </button>

          {mergeMode && mergeSelection.length >= 2 && (
            <button
              onClick={confirmMerge}
              className="h-9 px-4 text-sm font-medium rounded-lg bg-[#007AFF] text-white hover:bg-[#0066DD] transition-colors duration-150"
            >
              Merge {mergeSelection.length} tables
            </button>
          )}
        </div>
      </div>

      {/* Zones */}
      {zones
        .filter((z) => activeZone === 'All' || z === activeZone)
        .map((zone) => {
          const list = filteredTables.filter((t) => t.zone === zone);
          if (!list.length) return null;
          return (
            <section key={zone} className="mb-8">
              <div className="flex items-baseline justify-between mb-3">
                <h2 className="text-sm font-medium text-[#5E554A]">{zone}</h2>
                <span className="text-xs font-mono tabular text-[#7B7266]">{list.length} tables</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {list.map((tbl) => {
                  const st = STATUS_META[tbl.status];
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
                        'bg-white rounded-xl border p-5 flex flex-col justify-between min-h-[176px] shadow-[0_1px_2px_rgba(31,27,22,0.04)] transition-colors duration-150',
                        isMergeSelected
                          ? 'border-[#007AFF] ring-1 ring-[#007AFF]'
                          : isTransferTarget
                            ? 'border-[#30B0C7] ring-1 ring-[#30B0C7] cursor-pointer'
                            : mergeMode && (tbl.status === 'available' || tbl.isMergeParent)
                              ? 'border-[#1F1B16]/20 hover:border-[#007AFF] cursor-pointer'
                              : 'border-[#1F1B16]/[0.08]'
                      )}
                    >
                      <div>
                        {/* Header: Table Name + Signature Dot & Status */}
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-2xl leading-none text-[#1F1B16]">{tbl.number}</h3>
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5E554A]">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: st.dot }} />
                            <span>{st.label}</span>
                          </span>
                        </div>

                        <p className="text-xs font-mono tabular text-[#7B7266] mt-1 flex items-center gap-1.5">
                          <Users size={14} strokeWidth={1.5} />
                          <span>{tbl.capacity} seats</span>
                          {tbl.assignedWaiterName && <span>· {tbl.assignedWaiterName.split(' ')[0]}</span>}
                        </p>

                        {/* Guest & Allergy Context */}
                        {tbl.guestName && (
                          <div className="mt-3 pt-3 border-t border-[#1F1B16]/[0.06]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-medium text-[#1F1B16] truncate">{tbl.guestName}</span>
                              {tbl.guestTier === 'VIP Gold' && (
                                <span className="text-xs font-mono text-[#AF52DE]">VIP</span>
                              )}
                            </div>
                            {tbl.guestAllergies && tbl.guestAllergies.length > 0 && (
                              <p className="text-xs text-[#FF5A52] flex items-center gap-1.5 mt-1">
                                <AlertTriangle size={14} strokeWidth={1.5} />
                                <span>Allergy: {tbl.guestAllergies.join(', ')}</span>
                              </p>
                            )}
                          </div>
                        )}

                        {/* Reservation Details */}
                        {tbl.status === 'reserved' && tbl.reservation && (
                          <div className="mt-3 pt-3 border-t border-[#1F1B16]/[0.06] space-y-1">
                            <p className="text-sm font-medium text-[#1F1B16] truncate">
                              {tbl.reservation.guestName} · {tbl.reservation.partySize} guests
                            </p>
                            <p className="text-xs font-mono tabular text-[#5E554A]">
                              {tbl.reservation.time}
                              {resMins !== null && resMins <= 45 && resMins >= -15 && (
                                <span className="ml-2 text-[#FF9500]">
                                  {resMins > 0 ? `in ${resMins}m` : 'Hold'}
                                </span>
                              )}
                              {resMins !== null && resMins < -15 && (
                                <span className="ml-2 text-[#FF5A52]">Guest late</span>
                              )}
                            </p>
                            {tbl.reservation.notes && (
                              <p className="text-xs text-[#7B7266] line-clamp-1">{tbl.reservation.notes}</p>
                            )}
                          </div>
                        )}

                        {/* Seated Time & Running Bill */}
                        {(tbl.status === 'occupied' || tbl.status === 'billed') && (
                          <div className="mt-3 flex items-center justify-between text-xs font-mono tabular">
                            <span className="text-[#7B7266]">{mins}m seated</span>
                            {activeOrder && (
                              <span className="text-sm font-medium text-[#1F1B16]">
                                {currency}{activeOrder.total.toFixed(2)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Footer Actions */}
                      {!mergeMode && !transferFromId && (
                        <div className="mt-4 pt-3 border-t border-[#1F1B16]/[0.06] flex items-center gap-2">
                          {tbl.status === 'available' && (
                            <>
                              <button
                                onClick={(e) => { e.stopPropagation(); onSeatWalkIn(tbl); }}
                                className="flex-1 h-8 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#332D25] transition-colors duration-150"
                              >
                                <UserPlus size={14} strokeWidth={1.5} />
                                <span>Seat</span>
                              </button>
                              <button
                                onClick={(e) => { e.stopPropagation(); onReserve(tbl); }}
                                className="h-8 px-3 rounded-lg border border-[#1F1B16]/12 bg-white text-[#5E554A] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:text-[#1F1B16] hover:bg-[#F7F4EE] transition-colors duration-150"
                              >
                                <Phone size={14} strokeWidth={1.5} />
                                <span>Book</span>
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
                              className="w-full h-8 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium hover:bg-[#332D25] transition-colors duration-150"
                            >
                              Seat reserved party
                            </button>
                          )}

                          {(tbl.status === 'occupied' || tbl.status === 'billed') && (
                            <>
                              {activeOrder && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onOpenBill(activeOrder.id); }}
                                  className="flex-1 h-8 px-3 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#332D25] transition-colors duration-150"
                                >
                                  <Receipt size={14} strokeWidth={1.5} />
                                  <span>Bill</span>
                                </button>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); setTransferFromId(tbl.id); }}
                                className="h-8 w-8 rounded-lg border border-[#1F1B16]/12 bg-white text-[#5E554A] inline-flex items-center justify-center hover:text-[#1F1B16] hover:bg-[#F7F4EE] transition-colors duration-150"
                                title="Move table"
                              >
                                <ArrowRightLeft size={14} strokeWidth={1.5} />
                              </button>
                            </>
                          )}

                          {tbl.status === 'awaiting_bus' && (
                            <button
                              onClick={(e) => { e.stopPropagation(); cleanTable(tbl.id); }}
                              className="w-full h-8 px-3 rounded-lg border border-[#34C759] bg-white text-[#1F1B16] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#34C759]/10 transition-colors duration-150"
                            >
                              <Check size={14} strokeWidth={1.5} className="text-[#34C759]" />
                              <span>Cleaned — make free</span>
                            </button>
                          )}

                          {tbl.isMergeParent && (
                            <button
                              onClick={(e) => { e.stopPropagation(); splitTable(tbl.id); }}
                              className="h-8 px-2.5 rounded-lg border border-[#1F1B16]/12 bg-white text-[#5E554A] text-xs font-medium inline-flex items-center gap-1 hover:text-[#1F1B16]"
                              title="Split merged tables"
                            >
                              <Scissors size={14} strokeWidth={1.5} />
                              <span>Split</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
    </div>
  );
}
