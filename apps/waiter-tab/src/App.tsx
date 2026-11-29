import React, { useEffect, useState } from 'react';
import { Users, Flame, RefreshCw } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import TableRadar from './components/TableRadar';
import OrderPad from './components/OrderPad';
import SmartChefRouter from './components/SmartChefRouter';

export default function App() {
  const { snapshot, loading, initConnection } = useRestoClientStore();
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedWaiterId, setSelectedWaiterId] = useState<string>('W01');
  const [showChefQueue, setShowChefQueue] = useState(false);

  useEffect(() => {
    initConnection('waiter-tab');
  }, [initConnection]);

  const waiters = (snapshot?.staff ?? []).filter((s) => s.role === 'Waiter');
  const currentWaiter = waiters.find((w) => w.id === selectedWaiterId) || waiters[0];
  const tables = snapshot?.tables ?? [];
  const selectedTable = tables.find((t) => t.id === selectedTableId) || null;
  const venue = snapshot?.venue;

  const readyCount = (snapshot?.orders ?? [])
    .filter((o) => !o.payment || o.payment.status !== 'paid')
    .reduce((acc, o) => acc + o.items.filter((i) => i.status === 'ready').length, 0);

  if (loading && !snapshot) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F7F4EE] text-[#5E554A] gap-2">
        <RefreshCw size={16} strokeWidth={1.5} className="text-[#7B7266]" />
        <p className="text-sm font-medium">Connecting waiter tablet</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#F7F4EE] text-[#1F1B16] overflow-hidden">
      {/* Header */}
      <header className="bg-[#FDFBF7] border-b border-[#1F1B16]/[0.08] px-5 h-14 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-5 h-5 rounded-full border-2 border-[#1F1B16] flex items-center justify-center shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1F1B16]" />
          </span>
          <h1 className="text-base font-medium text-[#1F1B16]">
            {venue?.restaurantName || 'RestoMe'}
          </h1>
          <span className="text-xs font-mono text-[#7B7266]">Waiter tab</span>
        </div>

        <div className="flex items-center gap-2">
          {readyCount > 0 && (
            <span className="hidden md:inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-[#1F1B16]/[0.08] text-xs font-medium text-[#1F1B16]">
              <span className="w-2 h-2 rounded-full bg-[#34C759]" />
              <span className="font-mono tabular">{readyCount}</span>
              <span>ready to serve</span>
            </span>
          )}

          <button
            onClick={() => setShowChefQueue(!showChefQueue)}
            className={`h-8 flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium transition-colors duration-150 ${
              showChefQueue
                ? 'bg-[#1F1B16] text-[#FDFBF7] border-[#1F1B16]'
                : 'bg-white text-[#5E554A] border-[#1F1B16]/[0.08] hover:text-[#1F1B16]'
            }`}
          >
            <Flame size={15} strokeWidth={1.5} />
            <span>Chef queue</span>
          </button>

          <div className="h-8 flex items-center gap-1.5 border border-[#1F1B16]/[0.08] rounded-lg px-2.5 bg-white">
            <Users size={14} strokeWidth={1.5} className="text-[#7B7266]" />
            <select
              value={currentWaiter?.id || ''}
              onChange={(e) => setSelectedWaiterId(e.target.value)}
              className="text-xs font-medium text-[#1F1B16] bg-transparent focus:outline-none"
            >
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isActive ? '' : '(Off)'}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {showChefQueue && <SmartChefRouter onClose={() => setShowChefQueue(false)} />}

      <div className="flex-1 flex overflow-hidden">
        <TableRadar
          waiterId={currentWaiter?.id || 'W01'}
          waiterName={currentWaiter?.name || 'Waiter'}
          selectedTableId={selectedTableId}
          onSelectTable={setSelectedTableId}
        />
        <OrderPad
          table={selectedTable}
          waiterId={currentWaiter?.id || 'W01'}
          waiterName={currentWaiter?.name || 'Waiter'}
        />
      </div>
    </div>
  );
}
