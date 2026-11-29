import React, { useEffect, useState } from 'react';
import { Tablet, Users, Flame, RefreshCw } from 'lucide-react';
import { useRestoClientStore } from '@shared/createRestoClientStore';
import { ConnectionPill } from '@shared/ConnectionPill';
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

  // Ready dishes alert count for waiter
  const readyCount = (snapshot?.orders ?? [])
    .filter((o) => !o.payment || o.payment.status !== 'paid')
    .reduce((acc, o) => acc + o.items.filter((i) => i.status === 'ready').length, 0);

  if (loading && !snapshot) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-[#F8FAFC] text-slate-600 gap-2">
        <RefreshCw className="animate-spin text-[#007AFF]" size={24} />
        <p className="text-sm font-medium">Connecting Waiter Tablet...</p>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-hidden">
      {/* Tablet Header */}
      <header className="bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#007AFF] text-white flex items-center justify-center">
            <Tablet size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900">
                {venue?.restaurantName || 'RestoMe'}
              </h1>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                Waiter Tab
              </span>
            </div>
          </div>
        </div>

        {/* Waiter Selector & Live Alerts */}
        <div className="flex items-center gap-2">
          {readyCount > 0 && (
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#34C759]/15 text-[#238A3D] text-xs font-bold">
              {readyCount} Dish(es) Ready to Serve
            </span>
          )}

          <button
            onClick={() => setShowChefQueue(!showChefQueue)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
              showChefQueue
                ? 'bg-[#FF9500] text-white border-[#FF9500]'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Flame size={13} /> Chef Queue
          </button>

          <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50">
            <Users size={13} className="text-[#007AFF]" />
            <select
              value={currentWaiter?.id || ''}
              onChange={(e) => setSelectedWaiterId(e.target.value)}
              className="text-xs font-semibold text-slate-800 bg-transparent focus:outline-none"
            >
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isActive ? '' : '(Off)'}
                </option>
              ))}
            </select>
          </div>

          <ConnectionPill role="waiter-tab" />
        </div>
      </header>

      {showChefQueue && <SmartChefRouter onClose={() => setShowChefQueue(false)} />}

      {/* Main Split Tablet Layout */}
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
