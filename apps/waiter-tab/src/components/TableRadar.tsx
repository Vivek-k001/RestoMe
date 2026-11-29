import React, { useState } from 'react';
import { Search, AlertTriangle, ArrowRightLeft, Receipt, UserPlus } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';
import clsx from 'clsx';

const DOT: Record<string, string> = {
  available: 'bg-[#34C759]',
  occupied: 'bg-[#007AFF]',
  billed: 'bg-[#FFCC00]',
  awaiting_bus: 'bg-[#FF5A52]',
  reserved: 'bg-[#AF52DE]',
};

function elapsedMins(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

interface Props {
  waiterId: string;
  waiterName: string;
  selectedTableId: string | null;
  onSelectTable: (id: string | null) => void;
}

export default function TableRadar({ waiterId, waiterName, selectedTableId, onSelectTable }: Props) {
  const { snapshot, seatTable, requestBill, transferTable } = useRestoClientStore();
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'mine'>('all');
  const [transferSourceId, setTransferSourceId] = useState<string | null>(null);

  const tables = snapshot?.tables ?? [];
  const orders = snapshot?.orders ?? [];
  const visible = tables
    .filter((t) => !tables.some((p) => p.mergedWith?.includes(t.id)))
    .filter((t) => {
      if (filterMode === 'mine') return t.assignedWaiterId === waiterId;
      return true;
    })
    .filter((t) =>
      !query.trim() ||
      t.number.toLowerCase().includes(query.toLowerCase()) ||
      (t.guestName || '').toLowerCase().includes(query.toLowerCase())
    );

  async function handleCardTap(tbl: RestaurantTable) {
    if (transferSourceId) {
      if (tbl.status === 'available') {
        await transferTable(transferSourceId, tbl.id);
        onSelectTable(tbl.id);
        setTransferSourceId(null);
      }
      return;
    }
    onSelectTable(tbl.id);
  }

  return (
    <aside className="w-72 shrink-0 bg-white border-r border-slate-200 flex flex-col">
      {/* Enter / Type Table Name Filter */}
      <div className="p-3 border-b border-slate-200 space-y-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type table name (e.g. Table 4)..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#007AFF]"
          />
        </div>
        <div className="flex gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-semibold">
          <button
            onClick={() => setFilterMode('all')}
            className={`flex-1 py-1 rounded-md ${filterMode === 'all' ? 'bg-white text-[#007AFF]' : 'text-slate-500'}`}
          >
            All Tables
          </button>
          <button
            onClick={() => setFilterMode('mine')}
            className={`flex-1 py-1 rounded-md ${filterMode === 'mine' ? 'bg-white text-[#007AFF]' : 'text-slate-500'}`}
          >
            My Tables
          </button>
        </div>

        {transferSourceId && (
          <div className="p-2 rounded bg-[#30B0C7]/10 border border-[#30B0C7] text-[11px] text-[#17788B] font-semibold flex items-center justify-between">
            <span>Tap an available table to move</span>
            <button onClick={() => setTransferSourceId(null)} className="underline">Cancel</button>
          </div>
        )}
      </div>

      {/* Table Cards */}
      <div className="flex-1 overflow-auto p-2.5 space-y-2">
        {visible.map((tbl) => {
          const isSel = selectedTableId === tbl.id;
          const activeOrder = orders.find((o) => o.tableId === tbl.id && o.payment?.status !== 'paid');
          const readyItems = activeOrder?.items.filter((i) => i.status === 'ready').length ?? 0;
          const isMine = tbl.assignedWaiterId === waiterId;
          const isTransferTarget = Boolean(transferSourceId && tbl.status === 'available');

          return (
            <div
              key={tbl.id}
              onClick={() => handleCardTap(tbl)}
              className={clsx(
                'p-3 rounded-xl border cursor-pointer transition-colors',
                isSel ? 'border-[#007AFF] bg-[#007AFF]/5' : 'border-slate-200 bg-white hover:border-slate-300',
                isTransferTarget && 'ring-2 ring-[#30B0C7]'
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${DOT[tbl.status]}`} />
                  <span className="text-sm font-bold text-slate-900">{tbl.number}</span>
                </div>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                  {tbl.capacity}p · {tbl.status === 'awaiting_bus' ? 'Needs Cleaning' : tbl.status === 'billed' ? 'Waiting to Pay' : tbl.status === 'occupied' ? 'Seated' : tbl.status}
                </span>
              </div>

              {tbl.guestName && (
                <p className="text-xs font-semibold text-slate-700 mt-1 truncate">
                  {tbl.guestName}
                  {tbl.guestTier === 'VIP Gold' && (
                    <span className="ml-1.5 text-[10px] text-[#AF52DE] font-bold">VIP</span>
                  )}
                </p>
              )}

              {tbl.assignedWaiterName && (
                <p className={`text-[11px] mt-0.5 ${isMine ? 'text-[#007AFF] font-semibold' : 'text-slate-400'}`}>
                  Waiter: {tbl.assignedWaiterName}
                  {tbl.status === 'occupied' && ` · ${elapsedMins(tbl.seatedAt)}m`}
                </p>
              )}

              {tbl.guestAllergies && tbl.guestAllergies.length > 0 && (
                <p className="text-[11px] font-bold text-[#FF5A52] flex items-center gap-1 mt-1">
                  <AlertTriangle size={11} /> Allergy: {tbl.guestAllergies.join(', ')}
                </p>
              )}

              {readyItems > 0 && (
                <div className="mt-1.5 px-2 py-1 rounded bg-[#34C759]/15 text-[#238A3D] text-[11px] font-bold">
                  {readyItems} Dish(es) READY to serve!
                </div>
              )}

              {/* Quick Table Actions when selected */}
              {isSel && !transferSourceId && (
                <div className="mt-2 pt-2 border-t border-slate-200/70 flex gap-1.5">
                  {tbl.status === 'available' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        seatTable(tbl.id, { waiterId, waiterName, guestName: 'Walk-in Guest' });
                      }}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-[#007AFF] text-white text-[11px] font-semibold"
                    >
                      <UserPlus size={11} /> Seat Guest
                    </button>
                  )}
                  {tbl.status === 'occupied' && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); setTransferSourceId(tbl.id); }}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded border border-slate-200 bg-white text-slate-700 text-[11px] font-semibold"
                      >
                        <ArrowRightLeft size={11} /> Move Table
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); requestBill(tbl.id); }}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-[#FFCC00] text-slate-900 text-[11px] font-bold"
                      >
                        <Receipt size={11} /> Ask for Bill
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
