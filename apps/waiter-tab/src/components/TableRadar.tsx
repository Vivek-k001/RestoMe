import React, { useState } from 'react';
import { Search, AlertTriangle, ArrowRightLeft, Receipt, UserPlus } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import type { RestaurantTable } from '@shared/types';
import clsx from 'clsx';

const STATUS_LABEL: Record<string, { label: string; dot: string }> = {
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
    .filter((t) => (filterMode === 'mine' ? t.assignedWaiterId === waiterId : true))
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
    <aside className="w-[272px] shrink-0 bg-[#FDFBF7] border-r border-[#1F1B16]/[0.08] flex flex-col">
      <div className="p-3 border-b border-[#1F1B16]/[0.08] space-y-2">
        <div className="relative">
          <Search size={14} strokeWidth={1.5} className="absolute left-3 top-2.5 text-[#7B7266]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tables"
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#1F1B16]/10 rounded-lg focus:outline-none focus:border-[#007AFF]"
          />
        </div>

        <div className="grid grid-cols-2 gap-1 bg-[#EFE9DF] p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setFilterMode('all')}
            className={`h-7 rounded-md transition-colors duration-150 ${
              filterMode === 'all' ? 'bg-white text-[#1F1B16]' : 'text-[#5E554A]'
            }`}
          >
            All tables
          </button>
          <button
            onClick={() => setFilterMode('mine')}
            className={`h-7 rounded-md transition-colors duration-150 ${
              filterMode === 'mine' ? 'bg-white text-[#1F1B16]' : 'text-[#5E554A]'
            }`}
          >
            My tables
          </button>
        </div>

        {transferSourceId && (
          <div className="p-2.5 rounded-lg bg-[#EFE9DF] border border-[#1F1B16]/15 text-xs text-[#1F1B16] flex items-center justify-between">
            <span>Tap an available table</span>
            <button onClick={() => setTransferSourceId(null)} className="underline font-medium">Cancel</button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-3 space-y-2">
        {visible.map((tbl) => {
          const isSel = selectedTableId === tbl.id;
          const st = STATUS_LABEL[tbl.status] || { label: tbl.status, dot: '#7B7266' };
          const activeOrder = orders.find((o) => o.tableId === tbl.id && o.payment?.status !== 'paid');
          const readyItems = activeOrder?.items.filter((i) => i.status === 'ready').length ?? 0;
          const isMine = tbl.assignedWaiterId === waiterId;
          const isTransferTarget = Boolean(transferSourceId && tbl.status === 'available');

          return (
            <div
              key={tbl.id}
              onClick={() => handleCardTap(tbl)}
              className={clsx(
                'p-3 rounded-xl border cursor-pointer transition-colors duration-150',
                isSel
                  ? 'border-[#007AFF] bg-white shadow-[0_1px_2px_rgba(31,27,22,0.05)]'
                  : 'border-[#1F1B16]/[0.08] bg-white hover:border-[#1F1B16]/20',
                isTransferTarget && 'ring-1 ring-[#30B0C7] border-[#30B0C7]'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: st.dot }} />
                  <span className="text-sm font-medium text-[#1F1B16]">{tbl.number}</span>
                </div>
                <span className="text-xs font-mono tabular text-[#7B7266]">
                  {tbl.capacity}p · {st.label}
                </span>
              </div>

              {tbl.guestName && (
                <p className="text-xs text-[#1F1B16] mt-1.5 truncate">
                  {tbl.guestName}
                  {tbl.guestTier === 'VIP Gold' && (
                    <span className="ml-2 font-mono text-[#AF52DE]">VIP</span>
                  )}
                </p>
              )}

              {tbl.assignedWaiterName && (
                <p className={`text-xs mt-0.5 font-mono tabular ${isMine ? 'text-[#007AFF]' : 'text-[#7B7266]'}`}>
                  {tbl.assignedWaiterName.split(' ')[0]}
                  {tbl.status === 'occupied' && ` · ${elapsedMins(tbl.seatedAt)}m`}
                </p>
              )}

              {tbl.guestAllergies && tbl.guestAllergies.length > 0 && (
                <p className="text-xs text-[#FF5A52] flex items-center gap-1.5 mt-1.5">
                  <AlertTriangle size={14} strokeWidth={1.5} /> {tbl.guestAllergies.join(', ')}
                </p>
              )}

              {readyItems > 0 && (
                <div className="mt-2 px-2.5 py-1 rounded-md bg-[#34C759]/10 text-[#16A34A] text-xs font-medium">
                  {readyItems} ready to serve
                </div>
              )}

              {isSel && !transferSourceId && (
                <div className="mt-2.5 pt-2.5 border-t border-[#1F1B16]/[0.06] flex gap-1.5">
                  {tbl.status === 'available' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        seatTable(tbl.id, { waiterId, waiterName, guestName: 'Walk-in guest' });
                      }}
                      className="flex-1 h-8 flex items-center justify-center gap-1.5 rounded-lg bg-[#1F1B16] text-[#FDFBF7] text-xs font-medium"
                    >
                      <UserPlus size={14} strokeWidth={1.5} /> Seat guest
                    </button>
                  )}
                  {tbl.status === 'occupied' && (
                    <>
                      <button
                        onClick={(e) => { e.stopPropagation(); setTransferSourceId(tbl.id); }}
                        className="flex-1 h-8 flex items-center justify-center gap-1 rounded-lg border border-[#1F1B16]/12 bg-white text-[#5E554A] text-xs font-medium"
                      >
                        <ArrowRightLeft size={14} strokeWidth={1.5} /> Move
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); requestBill(tbl.id); }}
                        className="flex-1 h-8 flex items-center justify-center gap-1 rounded-lg bg-[#EFE9DF] text-[#1F1B16] text-xs font-medium"
                      >
                        <Receipt size={14} strokeWidth={1.5} /> Ask bill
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
